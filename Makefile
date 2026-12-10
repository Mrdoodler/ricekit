# make install PREFIX=/usr DESTDIR=pkgdir   (used by the .deb and the PKGBUILD)
PREFIX ?= /usr/local
DESTDIR ?=
VERSION := $(shell cat VERSION)

.PHONY: install data test deb web
install:
	install -d $(DESTDIR)$(PREFIX)/bin $(DESTDIR)$(PREFIX)/share/ricekit
	cp -r share/. $(DESTDIR)$(PREFIX)/share/ricekit/
	install -m755 bin/ricekit $(DESTDIR)$(PREFIX)/bin/ricekit
	install -Dm644 LICENSE $(DESTDIR)$(PREFIX)/share/licenses/ricekit/LICENSE
	install -Dm644 THIRD_PARTY.md $(DESTDIR)$(PREFIX)/share/doc/ricekit/THIRD_PARTY.md

data:
	node scripts/build-data.mjs

web:
	npm run dev

test:
	bash tests/run.sh
	npx tsx tests/site-commands.ts

deb:
	bash packaging/deb/build.sh
