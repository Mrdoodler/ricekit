# make install PREFIX=/usr DESTDIR=pkgdir   (used by the .deb and the PKGBUILD)
PREFIX ?= /usr/local
DESTDIR ?=
VERSION := $(shell cat VERSION)

.PHONY: install data test deb site
install:
	install -d $(DESTDIR)$(PREFIX)/bin $(DESTDIR)$(PREFIX)/share/ricekit
	cp -r share/. $(DESTDIR)$(PREFIX)/share/ricekit/
	install -m755 bin/ricekit $(DESTDIR)$(PREFIX)/bin/ricekit
	install -Dm644 LICENSE $(DESTDIR)$(PREFIX)/share/licenses/ricekit/LICENSE
	install -Dm644 THIRD_PARTY.md $(DESTDIR)$(PREFIX)/share/doc/ricekit/THIRD_PARTY.md

data:
	node scripts/build-data.mjs
	cp install.sh site/install

test:
	bash tests/run.sh
	node tests/site-commands.mjs

deb:
	bash packaging/deb/build.sh
