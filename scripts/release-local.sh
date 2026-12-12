#!/usr/bin/env bash
# Release do pacote pela máquina do dev (molde do release-local.sh do cq-posprinter):
#   1. confere branch, identidade do git e árvore limpa
#   2. npm ci, suíte inteira de testes, build e doc, e confere que dist/ e doc comitados são os gerados
#   3. push na master e na production com a tag, num push só
#
# A versão nunca vai para o package.json: sai da tag (o npm só precisa dela para o #semver:).
#
# Uso: ./scripts/release-local.sh [--dry-run] [--minor|--major]
#   --dry-run  faz 1 e 2 e mostra a tag que sairia: nada vai para o git.
#              Identidade diferente, alteração sem commit e dist/ ou doc ainda sem commit
#              viram aviso, e a comparação é feita com a cópia em disco. Fora do dry-run, param a release.
#   --minor    fix, opção ou transporte novo (padrão é patch).
#   --major    mudança de byte no perfil compat.
set -euo pipefail

DRY_RUN=0
BUMP=patch
for arg in "$@"; do
    case "$arg" in
        --dry-run) DRY_RUN=1 ;;
        --minor) BUMP=minor ;;
        --major) BUMP=major ;;
        *) echo "Uso: $0 [--dry-run] [--minor|--major]" >&2; exit 2 ;;
    esac
done

GIT_EMAIL='314819085+rh-albergoni@users.noreply.github.com'

step() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
info() { printf '    %s\n' "$*"; }
warn() { printf '    \033[1;33maviso: %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31mErro: %s\033[0m\n' "$*" >&2; exit 1; }
# no dry-run o problema vira aviso e a conferência segue. Na release de verdade, para.
fail_or_warn() { if [ "$DRY_RUN" = 1 ]; then warn "$1 (fora do dry-run, para aqui)"; else die "$1"; fi; }

ROOT=$(git rev-parse --show-toplevel) || die 'rode de dentro do repositório.'
cd "$ROOT"
[ -f package.json ] || die 'package.json não existe. Isto não é um pacote.'

# ----------------------------------------------------------------------------------------
step "Conferindo o ambiente ($(basename "$ROOT"))"

[ "$(git branch --show-current)" = master ] || die 'a release sai da master. Troque de branch.'
[ "$(git config user.email)" = "$GIT_EMAIL" ] || fail_or_warn "identidade do git é $(git config user.email), devia ser $GIT_EMAIL."
DIRTY=$(git status --porcelain --untracked-files=no | wc -l)
[ "$DIRTY" -eq 0 ] || fail_or_warn "há $DIRTY arquivo(s) alterado(s) sem commit. Faça o commit antes."
UNTRACKED=$(git status --porcelain | grep -c '^??' || true)
[ "$UNTRACKED" -eq 0 ] || info "$UNTRACKED caminho(s) fora do git. Ficam fora da release."
for cmd in git node npm python3; do
    command -v "$cmd" >/dev/null || die "comando $cmd não encontrado."
done
# com qualquer um destes o npm roda um install completo no clone a cada instalação pelo git
grep -qE '"(prepare|prepack|postinstall|preinstall|install|build)"[[:space:]]*:' package.json && die 'package.json tem script prepare/prepack/postinstall/preinstall/install/build. O consumidor rodaria um install completo.'

if [ "$DRY_RUN" = 1 ]; then
    info 'dry-run: sem git fetch, compara com o origin/master que já está aqui'
else
    git fetch --quiet --tags origin
fi
if git rev-parse --verify --quiet origin/master >/dev/null; then
    git merge-base --is-ancestor origin/master HEAD || die 'a master local está atrás do origin/master. Faça pull antes.'
fi
if git rev-parse --verify --quiet origin/production >/dev/null; then
    git merge-base --is-ancestor origin/production HEAD || die 'a production tem commits que não estão na master. Resolva antes.'
fi

SHA=$(git rev-parse HEAD)
LAST=$(git tag -l 'v[0-9]*.[0-9]*.[0-9]*' --sort=-v:refname | head -n1)
if [ -z "$LAST" ]; then
    NEXT=v1.0.0
else
    IFS=. read -r MAJ MIN PAT <<<"${LAST#v}"
    case "$BUMP" in
        major) NEXT="v$((MAJ + 1)).0.0" ;;
        minor) NEXT="v$MAJ.$((MIN + 1)).0" ;;
        *) NEXT="v$MAJ.$MIN.$((PAT + 1))" ;;
    esac
fi
info "commit:  ${SHA:0:7} $(git log -1 --format=%s | cut -c1-80)"
if [ -n "$LAST" ] && [ "$(git rev-list -n1 "$LAST")" = "$SHA" ]; then
    fail_or_warn "o commit já é a $LAST. Nada para lançar."
fi
info "versão:  ${LAST:-nenhuma} -> $NEXT"
[ "$DRY_RUN" = 1 ] && info 'modo: --dry-run (não publica nada)'

# cópia do que está em disco antes de gerar, para o dry-run comparar o que ainda não tem commit
SNAP=$(mktemp -d)
trap 'rm -rf "${SNAP:?}"' EXIT
cp -a dist "$SNAP/dist" 2>/dev/null || mkdir "$SNAP/dist"
cp -a docs "$SNAP/docs" 2>/dev/null || mkdir "$SNAP/docs"

# $1 = caminho gerado. Comitado: tem de bater com o commit. Sem commit: só o dry-run segue.
same_as_committed() {
    if [ -n "$(git ls-files -- "$1")" ]; then
        git diff --quiet --exit-code -- "$1" || die "o $1 mudou com o build. Comite a versão gerada antes."
        [ -z "$(git status --porcelain -- "$1")" ] || die "o build gerou arquivo novo em $1. Comite antes."
        info "$1 igual ao commit"
        return
    fi
    fail_or_warn "o $1 ainda não tem commit. Não dá para comparar com o commit."
    diff -rq "$SNAP/$1" "$1" >/dev/null || die "o $1 mudou com o build (comparado com a cópia em disco). Gere de novo antes de comitar."
    info "$1 igual à cópia em disco"
}

# ----------------------------------------------------------------------------------------
step 'Dependências (npm ci)'
npm ci --no-audit --no-fund >/dev/null

step 'Build e dist em dia'
npm run dist >/dev/null
same_as_committed dist
# o tsup tira o prefixo node:, então qualquer import ou require na entrada pura já é vazamento
grep -qE '\bimport\b|\brequire\(' dist/protocol.js dist/protocol.cjs && die 'a entrada /protocol importa algo. Ela precisa rodar fora do Node.'

step 'Testes (suíte inteira)'
npx vitest run

step 'Documentação'
python3 docs/site/build.py >/dev/null
same_as_committed docs

if [ "$DRY_RUN" = 1 ]; then
    step 'Dry-run concluído'
    info "sairia a $NEXT no commit ${SHA:0:7}. Os avisos acima param a release de verdade."
    info 'nada foi enviado para o git.'
    exit 0
fi

# ----------------------------------------------------------------------------------------
# Tag leve: o npm só precisa da tag para o #semver:. Vai tudo num push só: ou sobe tudo ou nada
step "Push na master, na production e da tag $NEXT"
git tag "$NEXT" "$SHA"
git push --atomic origin master master:production "refs/tags/$NEXT" || {
    git tag -d "$NEXT" >/dev/null
    die 'o push falhou e nada foi publicado. Rode de novo.'
}

step "Release $NEXT concluída"
info 'nos projetos que usam o pacote: npm update cq-scale'
