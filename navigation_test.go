package main

import "testing"

func TestNavigationAllowsHTTPSCrunchyroll(t *testing.T) {
	for _, address := range []string{
		"https://www.crunchyroll.com/watch/episode",
		"https://crunchyroll.com/",
		"https://sso.crunchyroll.com/login",
	} {
		if !allowNavigation(address) {
			t.Errorf("rejected %s", address)
		}
	}
}

func TestNavigationRejectsExternalAndInsecureDestinations(t *testing.T) {
	for _, address := range []string{
		"http://www.crunchyroll.com", "https://crunchyroll.com.example.org",
		"https://example.org/?next=crunchyroll.com", "https://crunchyroll.com:444",
		"https://guest@crunchyroll.com", "file:///C:/", "javascript:alert(1)", "about:blank",
	} {
		if allowNavigation(address) {
			t.Errorf("accepted %s", address)
		}
	}
}
