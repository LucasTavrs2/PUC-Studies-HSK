"""
Junta o progresso que chega de um aparelho com o que já está salvo.

Cada item (um cartão, um exercício, um item do plano) carrega "t", a hora em
que foi mexido pela última vez. Na junção fica sempre a versão mais nova de
cada item, então estudar no celular e no computador ao mesmo tempo não apaga
nada de nenhum dos dois.
"""
import re

SECOES = ("cards", "ex", "plan")
MAX_ITENS = 20000
MAX_CHAVE = 120
DATA_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class DadosInvalidos(ValueError):
    pass


def _t(item):
    t = item.get("t") if isinstance(item, dict) else None
    return t if isinstance(t, (int, float)) and not isinstance(t, bool) else 0


def limpar(dados):
    """Aceita só o formato esperado; o resto é ignorado."""
    if not isinstance(dados, dict):
        raise DadosInvalidos("formato inválido")
    limpo = {}
    for secao in SECOES:
        bloco = dados.get(secao)
        if bloco is None:
            continue
        if not isinstance(bloco, dict):
            raise DadosInvalidos(f"'{secao}' precisa ser um objeto")
        if len(bloco) > MAX_ITENS:
            raise DadosInvalidos(f"'{secao}' grande demais")
        limpo[secao] = {
            str(k)[:MAX_CHAVE]: v for k, v in bloco.items() if isinstance(v, dict) and len(v) <= 20
        }
    exame = dados.get("exam")
    if isinstance(exame, dict) and isinstance(exame.get("d"), str) and DATA_RE.match(exame["d"]):
        limpo["exam"] = {"d": exame["d"], "t": _t(exame)}
    return limpo


def juntar(salvo, novo):
    """Devolve (resultado, mudou)."""
    salvo = salvo if isinstance(salvo, dict) else {}
    resultado = {s: dict(salvo.get(s) or {}) for s in SECOES}
    mudou = False
    for secao in SECOES:
        for chave, item in (novo.get(secao) or {}).items():
            atual = resultado[secao].get(chave)
            if atual is None or _t(item) > _t(atual):
                resultado[secao][chave] = item
                mudou = True
    exame_salvo = salvo.get("exam")
    exame_novo = novo.get("exam")
    if exame_novo and (not isinstance(exame_salvo, dict) or _t(exame_novo) > _t(exame_salvo)):
        resultado["exam"] = exame_novo
        mudou = True
    elif isinstance(exame_salvo, dict):
        resultado["exam"] = exame_salvo
    resultado["v"] = 1
    return resultado, mudou
