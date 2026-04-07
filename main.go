package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"

	"github.com/salmanfaris22/nexgo/v2/pkg/builder"
	"github.com/salmanfaris22/nexgo/v2/pkg/config"
	"github.com/salmanfaris22/nexgo/v2/pkg/renderer"
	"github.com/salmanfaris22/nexgo/v2/pkg/server"

	portfolioSEO "portfolio/seo"
)

// Data loaders provide server-side data to templates.
var loaders = map[string]renderer.DataLoader{
	"/": func(req *http.Request, params map[string]string) (map[string]interface{}, error) {
		meta := portfolioSEO.HomeMeta()
		return map[string]interface{}{
			"seoTitle":       meta.Title,
			"seoDescription": meta.Description,
		}, nil
	},
}

func main() {
	cfg, err := config.Load(".")
	if err != nil {
		log.Fatal(err)
	}

	// Static build
	if len(os.Args) > 1 && os.Args[1] == "build" {
		b := builder.New(cfg)
		for route, loader := range loaders {
			b.RegisterDataLoader(route, loader)
		}
		if _, err := b.Build(); err != nil {
			log.Fatal(err)
		}
		return
	}

	srv, err := server.New(cfg)
	if err != nil {
		log.Fatal(err)
	}

	// Register data loaders for SSR
	for route, loader := range loaders {
		srv.RegisterDataLoader(route, loader)
	}

	// ---- SEO Endpoints (called automatically on every request) ----

	// RSS Feed — seo.RenderRSS
	srv.RegisterRoute("/rss.xml", func(w http.ResponseWriter, r *http.Request) {
		xml, err := portfolioSEO.RSSFeed()
		if err != nil {
			http.Error(w, "RSS generation failed", 500)
			return
		}
		w.Header().Set("Content-Type", "application/rss+xml; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=3600")
		w.Write(xml)
	})

	// Sitemap — seo.RenderSitemap + seo.AutoSitemap
	srv.RegisterRoute("/sitemap.xml", func(w http.ResponseWriter, r *http.Request) {
		xml, err := portfolioSEO.SitemapXML()
		if err != nil {
			http.Error(w, "Sitemap generation failed", 500)
			return
		}
		w.Header().Set("Content-Type", "application/xml; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=3600")
		w.Write(xml)
	})

	// Robots.txt — seo.RobotsTxt
	srv.RegisterRoute("/robots.txt", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		w.Header().Set("Cache-Control", "public, max-age=86400")
		w.Write([]byte(portfolioSEO.RobotsTxtContent()))
	})

	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt)
	defer cancel()

	if err := srv.Start(ctx); err != nil {
		log.Fatal(err)
	}
}
