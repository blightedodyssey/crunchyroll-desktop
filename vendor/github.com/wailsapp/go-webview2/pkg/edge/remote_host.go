//go:build windows

package edge

import (
	"fmt"
	"unsafe"

	"golang.org/x/sys/windows"
)

// WebView2 navigation and popup event interfaces from the Win32 SDK.
var (
	unknownIID               = windows.GUID{Data4: [8]byte{0xc0, 0, 0, 0, 0, 0, 0, 0x46}}
	navigationStartingIID, _ = windows.GUIDFromString("{9ADBE429-F36D-432B-9DDC-F8881FBD76E3}")
	newWindowRequestedIID, _ = windows.GUIDFromString("{D4C185FE-C81C-4989-97AF-2D3FA7AB5651}")
	scriptAddedIID, _        = windows.GUIDFromString("{B99369F3-9B11-47B5-BC6F-8E7895FCEA17}")
)

type remoteEventVTable struct {
	_IUnknownVtbl
	invoke ComProc
}

type remoteEvent struct {
	vtbl *remoteEventVTable
	iid  windows.GUID
	run  func(uintptr, uintptr) uintptr
}

// The Chromium instance holds the callbacks for the lifetime of its WebView.
var remoteEventMethods = remoteEventVTable{
	_IUnknownVtbl{
		NewComProc(func(h *remoteEvent, iid *windows.GUID, result *uintptr) uintptr {
			if result == nil {
				return 0x80004003
			}
			*result = 0
			if iid == nil || (*iid != unknownIID && *iid != h.iid) {
				return 0x80004002
			}
			*result = uintptr(unsafe.Pointer(h))
			return 0
		}),
		NewComProc(func(*remoteEvent) uintptr { return 1 }),
		NewComProc(func(*remoteEvent) uintptr { return 1 }),
	},
	NewComProc(func(h *remoteEvent, sender, args uintptr) uintptr { return h.run(sender, args) }),
}

type navigationArgs struct {
	vtbl *struct {
		_IUnknownVtbl
		getURI, getUserInitiated, getRedirected, getHeaders, getCancel, putCancel ComProc
	}
}

type popupArgs struct {
	vtbl *struct {
		_IUnknownVtbl
		getURI, putNewWindow, getNewWindow, putHandled, getHandled, getUserInitiated ComProc
	}
}

func eventURI(getURI ComProc, args uintptr) string {
	var raw *uint16
	hr, _, _ := getURI.Call(args, uintptr(unsafe.Pointer(&raw)))
	if hr != 0 || raw == nil {
		return ""
	}
	defer windows.CoTaskMemFree(unsafe.Pointer(raw))
	return windows.UTF16PtrToString(raw)
}

// StartRemotePage installs policy and script before the first navigation.
func (e *Chromium) StartRemotePage(address, script string, allow func(string) bool, dispatch func(func())) error {
	if allow == nil || !allow(address) {
		return fmt.Errorf("remote start URL is outside the navigation policy")
	}

	navigation := &remoteEvent{&remoteEventMethods, navigationStartingIID, func(_, raw uintptr) uintptr {
		args := (*navigationArgs)(unsafe.Pointer(raw))
		if !allow(eventURI(args.vtbl.getURI, raw)) {
			hr, _, _ := args.vtbl.putCancel.Call(raw, 1)
			return hr
		}
		return 0
	}}
	popup := &remoteEvent{&remoteEventMethods, newWindowRequestedIID, func(_, raw uintptr) uintptr {
		args := (*popupArgs)(unsafe.Pointer(raw))
		hr, _, _ := args.vtbl.putHandled.Call(raw, 1)
		if hr != 0 {
			return hr
		}

		var initiated int32
		hr, _, _ = args.vtbl.getUserInitiated.Call(raw, uintptr(unsafe.Pointer(&initiated)))
		if hr == 0 && initiated != 0 {
			target := eventURI(args.vtbl.getURI, raw)
			if allow(target) {
				dispatch(func() { e.Navigate(target) })
			}
		}
		return 0
	}}
	scriptAdded := &remoteEvent{&remoteEventMethods, scriptAddedIID, func(result, _ uintptr) uintptr {
		if int32(result) < 0 {
			e.errorCallback(fmt.Errorf("WebView2 script registration failed: %#x", uint32(result)))
		} else {
			dispatch(func() { e.Navigate(address) })
		}
		return 0
	}}
	e.remoteEvents = []*remoteEvent{navigation, popup, scriptAdded}

	var navigationToken, popupToken _EventRegistrationToken
	view := uintptr(unsafe.Pointer(e.webview))
	if hr, _, _ := e.webview.vtbl.AddNavigationStarting.Call(view, uintptr(unsafe.Pointer(navigation)), uintptr(unsafe.Pointer(&navigationToken))); hr != 0 {
		return fmt.Errorf("register WebView2 navigation policy: %#x", uint32(hr))
	}
	if hr, _, _ := e.webview.vtbl.AddNewWindowRequested.Call(view, uintptr(unsafe.Pointer(popup)), uintptr(unsafe.Pointer(&popupToken))); hr != 0 {
		return fmt.Errorf("register WebView2 popup policy: %#x", uint32(hr))
	}
	return e.webview.AddScriptToExecuteOnDocumentCreated(script, (*iCoreWebView2AddScriptToExecuteOnDocumentCreatedCompletedHandler)(unsafe.Pointer(scriptAdded)))
}
