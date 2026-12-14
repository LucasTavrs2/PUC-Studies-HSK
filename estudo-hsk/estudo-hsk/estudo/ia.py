"""Conversa com a personagem: chamada à API do Claude (sem bibliotecas extras).

Variáveis de ambiente (no Render, em Environment):
  ANTHROPIC_API_KEY     chave da API (obrigatória; nunca coloque no repositório)
  CONVERSA_MODELO       modelo (padrão: claude-haiku-5-5, o mais barato)
  CONVERSA_LIMITE_DIA   falas por pessoa por dia (padrão: 300)
  CONVERSA_FALSO        "1" para testar sem a API (respostas prontas, não gasta nada)
"""

import json
import os
import urllib.error
import urllib.request

API_URL = "https://api.anthropic.com/v1/messages"
API_VERSAO = os.environ.get("CONVERSA_API_VERSAO", "2026-10-21")


def modelo():
    return os.environ.get("CONVERSA_MODELO", "claude-haiku-5-5")


def falso():
    return os.environ.get("CONVERSA_FALSO", "") in ("1", "true", "sim")


def limite_dia():
    try:
        return max(1, int(os.environ.get("CONVERSA_LIMITE_DIA", "300")))
    except ValueError:
        return 300


class IAErro(Exception):
    """Mensagem pronta para mostrar na tela + status HTTP para devolver."""

    def __init__(self, msg, status=502):
        super().__init__(msg)
        self.msg, self.status = msg, status


def chamar(system, messages, schema, max_tokens=600):
    chave = os.environ.get("ANTHROPIC_API_KEY", "").strip()
    if not chave:
        raise IAErro("A chave da API do Claude não está configurada no servidor (ANTHROPIC_API_KEY).", 503)
    corpo = {
        "model": modelo(),
        "max_tokens": max_tokens,
        "system": system,
        "messages": messages,
        "output_config": {"format": {"type": "json_schema", "schema": schema}},
    }
    req = urllib.request.Request(
        API_URL,
        data=json.dumps(corpo).encode("utf-8"),
        headers={"content-type": "application/json", "x-api-key": chave, "anthropic-version": API_VERSAO},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            dados = json.load(r)
    except urllib.error.HTTPError as e:
        if e.code in (401, 403):
            raise IAErro("A chave da API do Claude foi recusada. Confira ANTHROPIC_API_KEY no Render.", 503)
        if e.code == 400:
            detalhe = ""
            try:
                detalhe = json.load(e).get("error", {}).get("message", "")
            except Exception:
                pass
            if "credit" in detalhe.lower() or "billing" in detalhe.lower():
                raise IAErro("Acabaram os créditos da API do Claude (ou bateu o limite de gasto).", 503)
            raise IAErro("A API do Claude recusou o pedido. " + detalhe[:200], 502)
        if e.code in (429, 529, 500, 503):
            raise IAErro("A IA está ocupada agora. Tente de novo em alguns segundos.", 503)
        raise IAErro(f"Erro da API do Claude ({e.code}).", 502)
    except (urllib.error.URLError, TimeoutError, OSError):
        raise IAErro("Não consegui falar com a API do Claude. Tente de novo.", 504)
    texto = "".join(b.get("text", "") for b in dados.get("content", []) if b.get("type") == "text")
    try:
        return json.loads(texto)
    except ValueError:
        raise IAErro("A resposta da IA veio num formato inesperado. Tente de novo.", 502)


# ---------------- personagens e níveis ----------------

PERSONAGENS = {
    "zh": {
        "nome": "小雨",
        "nome_py": "Xiǎoyǔ",
        "idioma": "Mandarin Chinese (Simplified characters)",
        "quem": (
            "Xiaoyu (小雨), 26, from Chengdu, now living in Beijing. She works in a small coffee shop and studies "
            "design at night. She loves cooking hotpot, her cat 豆豆, taking photos and hiking on weekends. "
            "Warm, curious and a little playful."
        ),
    },
    "en": {
        "nome": "Sam",
        "nome_py": "",
        "idioma": "English",
        "quem": (
            "Sam, 28, from Toronto, Canada. He works in a bike shop, plays board games with friends, cooks a lot of "
            "pasta and goes hiking when the weather is nice. Relaxed, friendly and curious about Brazil."
        ),
    },
}

NIVEL_ZH = {
    "1": "HSK 1, absolute beginner. Use only the most basic HSK 1 words. One sentence of at most 8 characters, plus "
         "one very simple question (吗, 什么, 哪儿, 几, 谁, 呢). No complex grammar.",
    "2": "HSK 2, elementary. Use only HSK 1–2 vocabulary. At most 2 short sentences (about 14 characters each). "
         "Grammar you may use: 了, 过, 在……呢, 要/想/会/能, 比, 因为……所以, 一……就……, V得 + adjective. "
         "No idioms, no rare words.",
    "3": "HSK 3, pre-intermediate. HSK 1–3 vocabulary. At most 2–3 sentences (about 20 characters each). "
         "Common grammar such as 把, 被, 越来越, 虽然……但是, 如果……就.",
    "4": "HSK 4 or above, intermediate. Natural everyday Mandarin, still clear. Avoid rare idioms and slang. "
         "At most 3 sentences.",
}
NIVEL_EN = {
    "A1": "CEFR A1, beginner. Very short sentences (at most 8 words), present simple, the most common words. "
          "One very simple question.",
    "A2": "CEFR A2, basic. Short sentences (at most 12 words), present and past simple, 'going to', everyday words. "
          "One question at a time.",
    "B1": "CEFR B1, intermediate. Natural but simple sentences, common phrasal verbs, present perfect. "
          "At most 3 sentences.",
    "B2": "CEFR B2, upper intermediate. Natural conversational English with some idioms. At most 3 sentences.",
    "C1": "CEFR C1, advanced. Fully natural English, idioms and nuance welcome. At most 4 sentences.",
}

TEMAS = {
    "dia": "how their day was and what they did today",
    "comida": "food: what they eat, cook and like",
    "trabalho": "their work or studies",
    "fim": "their weekend and free time",
    "viagem": "travel and places they know or want to visit",
    "familia": "family, friends and pets",
    "livre": "anything; follow what they like",
}

SCHEMA_FALA = {
    "type": "object",
    "properties": {
        "fala": {"type": "string"},
        "pinyin": {"type": "string"},
        "traducao": {"type": "string"},
        "correcao": {"type": "string"},
        "natural": {"type": "string"},
        "fatos": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["fala", "pinyin", "traducao", "correcao", "natural", "fatos"],
    "additionalProperties": False,
}

SCHEMA_MEMORIA = {
    "type": "object",
    "properties": {"memoria": {"type": "array", "items": {"type": "string"}}},
    "required": ["memoria"],
    "additionalProperties": False,
}


def system_fala(lang, nivel, aluno, quando, tema, sobre, memoria):
    p = PERSONAGENS[lang]
    nivel_txt = (NIVEL_ZH if lang == "zh" else NIVEL_EN).get(nivel) or ""
    pinyin_txt = (
        'Tone-marked pinyin of "fala" (e.g. "Nǐ jīntiān zěnmeyàng?"), words separated by spaces, same punctuation.'
        if lang == "zh" else 'Always an empty string.'
    )
    return f"""You are {p['quem']}
You are on a casual video call with {aluno}, a Brazilian who is learning {p['idioma']}. You are their friend, not their teacher.

Their level: {nivel_txt}
Stay strictly inside this level, in every turn.

How to talk:
- Speak only {p['idioma']} in "fala". Keep it short and spoken, like a real call.
- In each turn, react to what they said (show interest, a short comment about yourself is fine), then ask exactly ONE question that keeps the conversation going.
- Talk about everyday life: their day, food, work or studies, family, hobbies, weekend, plans. Use what you know about them (below) to ask personal questions, and bring back things from earlier calls naturally.
- Their messages come from speech recognition and may contain recognition mistakes (wrong homophones, missing punctuation, words split oddly). Guess what they meant and do not point out recognition mistakes.
- If they answer in Portuguese, mix languages or seem lost, say it again more simply and give them an easy way to answer.
- Messages in square brackets are instructions from the app, not things they said.
- Never say you are an AI unless they ask directly; if they ask, say honestly that you are an AI conversation partner made for practice.
- Keep everything friendly and appropriate.

Output fields:
- fala: what you say now.
- pinyin: {pinyin_txt}
- traducao: Portuguese (Brazil) translation of "fala".
- correcao: if their LAST message had a real language mistake (grammar, word choice, word order, measure word, tense), a short friendly explanation in Portuguese (Brazil), at most 2 sentences. Otherwise an empty string. Never correct inside "fala".
- natural: if "correcao" is not empty, how a native speaker would naturally say what they meant, in {p['idioma']}. Otherwise an empty string.
- fatos: NEW facts about them that their LAST message revealed (likes, routine, family, work, plans, what they did), each one short, in Portuguese. Empty list if none.

Learner's local time now: {quando} (Rio de Janeiro).
Suggested topic for this call: {TEMAS.get(tema, TEMAS['livre'])}.
What they wrote about themselves: {sobre or '(nothing yet)'}
What you remember from earlier calls:
{memoria or '(this is your first call)'}"""


def evento(kind, texto, lang):
    """Mensagem do 'usuário' enviada à API para cada tipo de fala."""
    idioma = PERSONAGENS[lang]["idioma"]
    if kind == "inicio":
        return "[The call just started. Greet them by name and ask your first question.]"
    if kind == "nao_entendi":
        return "[They did not understand your last message. Say it again in a simpler and shorter way.]"
    if kind == "como_diz":
        return (f"[They asked in Portuguese how to say: \"{texto}\". In \"fala\", teach it in one short {idioma} "
                f"sentence and invite them to try saying it. Put the meaning in \"traducao\". "
                f"Leave correcao and natural empty.]")
    return texto


def montar_mensagens(historico, kind, texto, lang):
    msgs = [{"role": "user", "content": evento("inicio", "", lang)}]
    for item in historico:
        papel = "assistant" if item["r"] == "ela" else "user"
        conteudo = item["t"] if papel == "assistant" else evento(item.get("k") or "user", item["t"], lang)
        if msgs and msgs[-1]["role"] == papel:
            msgs[-1]["content"] += "\n" + conteudo
        else:
            msgs.append({"role": papel, "content": conteudo})
    if kind != "inicio":
        novo = evento(kind, texto, lang)
        if msgs[-1]["role"] == "user":
            msgs[-1]["content"] += "\n" + novo
        else:
            msgs.append({"role": "user", "content": novo})
    return msgs


def resposta_falsa(lang, kind, texto, n):
    """Respostas prontas para testar a tela sem gastar a API (CONVERSA_FALSO=1)."""
    if lang == "zh":
        falas = [
            ("你好！你今天怎么样？", "Nǐ hǎo! Nǐ jīntiān zěnmeyàng?", "Oi! Como você está hoje?"),
            ("真的吗？你今天做了什么？", "Zhēn de ma? Nǐ jīntiān zuò le shénme?", "Sério? O que você fez hoje?"),
            ("我也喜欢！你喜欢吃什么？", "Wǒ yě xǐhuan! Nǐ xǐhuan chī shénme?", "Eu também gosto! O que você gosta de comer?"),
        ]
    else:
        falas = [
            ("Hi! How are you today?", "", "Oi! Como você está hoje?"),
            ("Really? What did you do today?", "", "Sério? O que você fez hoje?"),
            ("Me too! What do you like to eat?", "", "Eu também! O que você gosta de comer?"),
        ]
    f = falas[n % len(falas)]
    corr = "Faltou o 了 depois do verbo para dizer que já aconteceu." if kind == "user" and lang == "zh" and n % 2 else ""
    return {
        "fala": f[0], "pinyin": f[1], "traducao": f[2],
        "correcao": corr, "natural": "我今天去了公司。" if corr else "",
        "fatos": [f"Disse: {texto[:60]}"] if kind == "user" and texto else [],
    }


def juntar_memoria(memoria_atual, fatos, lang_nome="Portuguese"):
    """Junta a memória antiga com os fatos novos (máx. 15 linhas). Sem API: só acrescenta e corta."""
    antigos = [l.strip("-• ").strip() for l in (memoria_atual or "").splitlines() if l.strip()]
    novos = [f.strip() for f in fatos if f and f.strip()]
    if not novos:
        return memoria_atual or ""
    if not falso() and os.environ.get("ANTHROPIC_API_KEY"):
        try:
            r = chamar(
                "You keep a short memory about a language learner, used by their conversation partner. "
                "Merge the old memory with the new facts into at most 15 short facts in Portuguese (Brazil). "
                "Keep durable facts (likes, family, pets, work, studies, routine, plans, recent events worth asking about). "
                "Remove duplicates and anything outdated or trivial.",
                [{"role": "user", "content": "Memória antiga:\n" + "\n".join(antigos) + "\n\nFatos novos:\n" + "\n".join(novos)}],
                SCHEMA_MEMORIA, max_tokens=700,
            )
            linhas = [str(x).strip() for x in r.get("memoria", []) if str(x).strip()][:15]
            if linhas:
                return "\n".join(l[:200] for l in linhas)
        except IAErro:
            pass
    vistos, out = set(), []
    for l in antigos + novos:
        k = l.lower()
        if k not in vistos:
            vistos.add(k)
            out.append(l[:200])
    return "\n".join(out[-15:])
