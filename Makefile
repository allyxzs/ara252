.PHONY: build test demo grafico serve assets check clean
build:
	./bin/ara252 --version
test:
	node --test tests/*.test.ts
demo:
	./bin/ara252 demo
grafico:
	./bin/ara252 grafico assets/grafico.svg
serve:
	./bin/ara252 serve
assets:
	python3 tools/make_assets.py
check: test
	./bin/ara252 grafico /tmp/grafico-252.svg
	diff assets/grafico.svg /tmp/grafico-252.svg
	./bin/ara252 demo > /dev/null
	./bin/ara252 analisar exemplo/grupo-exemplo.json > /dev/null
clean:
	rm -rf node_modules dist
