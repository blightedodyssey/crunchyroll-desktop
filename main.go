package main

import (
	_ "embed"
	"encoding/json"
	"log"
	"net/url"
	"os"
	"path/filepath"
	"strings"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/windows"
)

const home = "https://www.crunchyroll.com/"

//go:embed assets/bento.css
var bento string

//go:embed assets/tiles.js
var tiles string

//go:embed assets/bootstrap.js
var bootstrap string

//go:embed assets/gold.js
var gold string

//go:embed assets/skip.js
var skip string

func allowNavigation(address string) bool {
	u, err := url.Parse(address)
	if err != nil || u.Scheme != "https" || u.User != nil || (u.Port() != "" && u.Port() != "443") {
		return false
	}
	host := strings.ToLower(u.Hostname())
	return host == "crunchyroll.com" || strings.HasSuffix(host, ".crunchyroll.com")
}

func main() {
	local := os.Getenv("LOCALAPPDATA")
	if local == "" {
		log.Fatal("LOCALAPPDATA is unavailable")
	}

	css, err := json.Marshal(bento)
	if err != nil {
		log.Fatal(err)
	}
	// skip goes first and stands alone: bootstrap returns early inside frames.
	script := skip + "\n(() => {\nconst bentoCSS = " + string(css) + ";\n" + tiles + "\n" + gold + "\n" + bootstrap + "\n})();"
	err = wails.Run(&options.App{
		Title:                            "CrunchyrollPG",
		Width:                            1360,
		Height:                           850,
		MinWidth:                         640,
		MinHeight:                        400,
		Frameless:                        true,
		BackgroundColour:                 options.NewRGB(19, 12, 32),
		EnableFraudulentWebsiteDetection: true,
		SingleInstanceLock: &options.SingleInstanceLock{
			UniqueId: "dcf74652-30ca-460c-8d67-61bfcb5ab7c3",
		},
		Windows: &windows.Options{
			Theme:               windows.Dark,
			WebviewUserDataPath: filepath.Join(local, "CustomCrunchyroll", "WebView2"),
			RemoteHost: &windows.RemoteHost{
				URL:             home,
				Script:          script,
				AllowNavigation: allowNavigation,
			},
		},
	})
	if err != nil {
		log.Fatal(err)
	}
}
