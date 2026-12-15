"""Voz de cada personagem: Azure AI Speech (vozes neurais), pela API REST, sem SDK.

Configuração no Render: AZURE_SPEECH_KEY e AZURE_SPEECH_REGION (ex.: eastus).
Sem essas variáveis, o site usa a voz do navegador (todas soam parecidas).
O plano gratuito (F0) do Azure dá 500 mil caracteres por mês e nunca cobra: quando acaba, para até o mês seguinte.
"""
import logging
import os
import urllib.error
import urllib.request
from xml.sax.saxutils import escape

from .ia import IAErro

log = logging.getLogger("estudo.conversa")

# personagem: (voz principal, voz reserva, ajuste de velocidade em %, ajuste de tom em %)
VOZES = {
    "xiaoyu": ("zh-CN-XiaoxiaoNeural", "zh-CN-XiaochenNeural", 0, 0),
    "dazhuang": ("zh-CN-YunjianNeural", "zh-CN-YunxiNeural", 0, -4),
    "wang": ("zh-CN-YunzeNeural", "zh-CN-YunyangNeural", -8, 0),
    "tangtang": ("zh-CN-XiaoyiNeural", "zh-CN-XiaomengNeural", 6, 4),
    "sam": ("en-CA-LiamNeural", "en-US-GuyNeural", 0, 0),
    "jack": ("en-AU-WilliamNeural", "en-AU-DarrenNeural", 3, 0),
    "eleanor": ("en-GB-SoniaNeural", "en-GB-LibbyNeural", -3, 0),
    "kai": ("en-GB-ElliotNeural", "en-GB-ThomasNeural", 5, 0),
}
# mais devagar nos níveis iniciais
VELOCIDADE = {"1": -30, "2": -20, "3": -10, "4": 0, "A1": -20, "A2": -12, "B1": -5, "B2": 0, "C1": 0}


def configurada():
    return bool(os.environ.get("AZURE_SPEECH_KEY", "").strip() and os.environ.get("AZURE_SPEECH_REGION", "").strip())


def limite_dia():
    """Caracteres de voz por pessoa por dia (8000 × 2 pessoas × 30 dias cabe nos 500 mil grátis)."""
    try:
        return max(0, int(os.environ.get("CONVERSA_VOZ_LIMITE_DIA", "8000")))
    except ValueError:
        return 8000


def ssml(voz, texto, velocidade, tom):
    local = "-".join(voz.split("-")[:2])
    return (
        f'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="{local}">'
        f'<voice name="{voz}"><prosody rate="{velocidade:+d}%" pitch="{tom:+d}%">{escape(texto)}</prosody></voice></speak>'
    )


def sintetizar(pid, texto, nivel, devagar=False):
    """Devolve o MP3 da fala. Se a voz principal não existir na região, tenta a reserva."""
    chave = os.environ.get("AZURE_SPEECH_KEY", "").strip()
    regiao = os.environ.get("AZURE_SPEECH_REGION", "").strip().lower().replace(" ", "")
    if not (chave and regiao):
        raise IAErro("Voz neural não configurada.", 503)
    principal, reserva, ajuste, tom = VOZES[pid]
    velocidade = max(-50, VELOCIDADE.get(nivel, 0) + ajuste - (25 if devagar else 0))
    url = f"https://{regiao}.tts.speech.microsoft.com/cognitiveservices/v1"
    for voz in (principal, reserva):
        req = urllib.request.Request(
            url,
            data=ssml(voz, texto, velocidade, tom).encode("utf-8"),
            headers={
                "Ocp-Apim-Subscription-Key": chave,
                "Content-Type": "application/ssml+xml",
                "X-Microsoft-OutputFormat": "audio-24khz-48kbitrate-mono-mp3",
                "User-Agent": "estudo-hsk",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=8) as r:
                audio = r.read()
            if audio:
                return audio
        except urllib.error.HTTPError as e:
            log.warning("voz: Azure respondeu %s para %s", e.code, voz)
            if e.code == 400 and voz == principal:
                continue  # voz não disponível nessa região: tenta a reserva
            if e.code in (401, 403):
                raise IAErro("A chave do Azure Speech foi recusada (ou acabou a cota grátis do mês).", 503)
            if e.code == 429:
                raise IAErro("Cota de voz do Azure esgotada por agora.", 503)
            raise IAErro(f"Erro do Azure Speech ({e.code}).", 502)
        except (urllib.error.URLError, TimeoutError, OSError):
            raise IAErro("Não consegui falar com o Azure Speech.", 504)
    raise IAErro("O Azure não devolveu áudio.", 502)
