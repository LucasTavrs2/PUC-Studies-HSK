import json

from django.contrib.auth import get_user_model
from django.test import Client, TestCase
from django.urls import reverse

from .models import Perfil, Progresso
from .progresso import juntar, limpar

User = get_user_model()


class CadastroELogin(TestCase):
    def cadastrar(self, nome="maria", nivel="2"):
        return self.client.post(
            reverse("cadastro"),
            {"first_name": "Maria", "username": nome, "password1": "dumpling88", "password2": "dumpling88", "nivel": nivel},
        )

    def test_cadastro_cria_perfil_com_turma(self):
        r = self.cadastrar(nivel="3")
        self.assertRedirects(r, reverse("estudar"), fetch_redirect_response=False)
        u = User.objects.get(username="maria")
        self.assertEqual(Perfil.objects.get(user=u).nivel, "3")

    def test_nome_repetido_sem_diferenciar_maiusculas(self):
        self.cadastrar("maria")
        self.client.logout()
        r = self.client.post(
            reverse("cadastro"),
            {"username": "Maria", "password1": "outrasenha77", "password2": "outrasenha77", "nivel": "2"},
        )
        self.assertContains(r, "Já existe uma conta")

    def test_login_sem_diferenciar_maiusculas(self):
        self.cadastrar("maria")
        self.client.logout()
        r = self.client.post(reverse("entrar"), {"username": "MARIA ", "password": "dumpling88"})
        self.assertRedirects(r, reverse("estudar"), fetch_redirect_response=False)

    def test_clique_duplo_no_cadastro_so_entra(self):
        self.cadastrar("maria")
        outro = Client()  # 2º envio chega sem a sessão do 1º
        r = outro.post(
            reverse("cadastro"),
            {"username": "maria", "password1": "dumpling88", "password2": "dumpling88", "nivel": "2"},
        )
        self.assertRedirects(r, reverse("estudar"), fetch_redirect_response=False)
        self.assertEqual(User.objects.filter(username__iexact="maria").count(), 1)

    def test_formulario_velho_nao_mostra_erro_feio(self):
        self.cadastrar("maria")
        c = Client(enforce_csrf_checks=True)
        r = c.post(reverse("cadastro"), {"username": "x"})
        self.assertContains(r, "Tente de novo", status_code=403)
        c.force_login(User.objects.get(username="maria"))
        r = c.post(reverse("cadastro"), {"username": "x"})
        self.assertRedirects(r, reverse("estudar"), fetch_redirect_response=False)
        r = c.put(reverse("api_progresso", args=["2"]), data="{}", content_type="application/json")
        self.assertEqual(r.status_code, 403)
        self.assertIn("erro", r.json())

    def test_turma_pronta_mostra_material(self):
        self.cadastrar(nivel="2")
        r = self.client.get(reverse("estudar"))
        self.assertContains(r, "Revisão HSK 2")
        self.assertContains(r, 'id="app-config"')

    def test_turma_em_preparacao(self):
        from unittest import mock

        from . import niveis

        self.cadastrar(nivel="1")
        falso = {k: dict(v) for k, v in niveis.NIVEIS.items()}
        falso["1"]["pronto"] = False
        with mock.patch.dict(niveis.NIVEIS, falso):
            r = self.client.get(reverse("estudar"))
        self.assertContains(r, "sendo preparado")

    def test_todas_as_turmas_abrem(self):
        for codigo in ("1", "2", "3"):
            self.cadastrar(nome=f"aluno{codigo}", nivel=codigo)
            r = self.client.get(reverse("estudar"))
            self.assertContains(r, f"Revisão HSK {codigo}")
            self.assertContains(r, f"dados/hsk{codigo}.js")
            self.client.logout()

    def test_precisa_login(self):
        r = self.client.get(reverse("estudar"))
        self.assertEqual(r.status_code, 302)
        self.assertIn(reverse("entrar"), r["Location"])


class ApiProgresso(TestCase):
    def setUp(self):
        self.a = User.objects.create_user("ana", password="x-senha-123")
        self.b = User.objects.create_user("bia", password="x-senha-123")
        self.url = reverse("api_progresso", args=["2"])

    def put(self, client, dados):
        return client.put(self.url, data=json.dumps(dados), content_type="application/json")

    def test_sem_login_401(self):
        self.assertEqual(self.client.get(self.url).status_code, 401)

    def test_salva_e_junta_por_item(self):
        self.client.force_login(self.a)
        self.put(self.client, {"cards": {"你好": {"b": 1, "t": 100}, "谢谢": {"b": 2, "t": 100}}})
        # outro aparelho manda uma versão mais nova de um e mais velha de outro
        r = self.put(self.client, {"cards": {"你好": {"b": 3, "t": 200}, "谢谢": {"b": 0, "t": 50}}})
        d = r.json()["dados"]
        self.assertEqual(d["cards"]["你好"]["b"], 3)
        self.assertEqual(d["cards"]["谢谢"]["b"], 2)
        self.assertEqual(self.client.get(self.url).json()["dados"]["cards"]["你好"]["b"], 3)

    def test_usuarios_separados(self):
        self.client.force_login(self.a)
        self.put(self.client, {"cards": {"你好": {"b": 5, "t": 1}}})
        c2 = Client()
        c2.force_login(self.b)
        self.assertEqual(c2.get(self.url).json()["dados"], {})
        self.assertEqual(Progresso.objects.count(), 1)

    def test_csrf_obrigatorio(self):
        c = Client(enforce_csrf_checks=True)
        c.force_login(self.a)
        self.assertEqual(self.put(c, {"cards": {}}).status_code, 403)

    def test_dados_invalidos(self):
        self.client.force_login(self.a)
        r = self.client.put(self.url, data="[1,2]", content_type="application/json")
        self.assertEqual(r.status_code, 400)

    def test_data_da_prova(self):
        self.client.force_login(self.a)
        self.put(self.client, {"exam": {"d": "2026-12-10", "t": 5}})
        r = self.put(self.client, {"exam": {"d": "2026-12-11", "t": 9}})
        self.assertEqual(r.json()["dados"]["exam"]["d"], "2026-12-11")
        r = self.put(self.client, {"exam": {"d": "<script>", "t": 99}})
        self.assertEqual(r.json()["dados"]["exam"]["d"], "2026-12-11")


class Juntar(TestCase):
    def test_limpar_ignora_lixo(self):
        self.assertEqual(limpar({"cards": {"a": 1, "b": {"t": 1}}, "x": 5}), {"cards": {"b": {"t": 1}}})

    def test_juntar_vazio(self):
        res, mudou = juntar({}, {"plan": {"2026-12-03:0": {"v": True, "t": 3}}})
        self.assertTrue(mudou)
        self.assertTrue(res["plan"]["2026-12-03:0"]["v"])


class LimiteDeTentativas(TestCase):
    def setUp(self):
        self.u = User.objects.create_user("lia", password="senha-certa-1")

    def errar(self, n, nome="lia"):
        for _ in range(n):
            self.client.post(reverse("entrar"), {"username": nome, "password": "errada"})

    def test_bloqueia_depois_de_10_erros_mesmo_com_senha_certa(self):
        self.errar(9)
        r = self.client.post(reverse("entrar"), {"username": "lia", "password": "senha-certa-1"})
        self.assertEqual(r.status_code, 302)  # 9 erros ainda deixam entrar (e zeram o contador)
        self.client.logout()
        self.errar(10)
        r = self.client.post(reverse("entrar"), {"username": "LIA", "password": "senha-certa-1"})
        self.assertContains(r, "Muitas tentativas com senha errada")
        from django.contrib.auth import authenticate

        self.assertIsNone(authenticate(username="lia", password="senha-certa-1"))  # vale para o /admin também

    def test_libera_depois_de_15_minutos(self):
        from datetime import timedelta

        from django.utils import timezone

        from .models import BloqueioLogin

        self.errar(10)
        BloqueioLogin.objects.filter(usuario="lia").update(bloqueado_ate=timezone.now() - timedelta(seconds=1))
        r = self.client.post(reverse("entrar"), {"username": "lia", "password": "senha-certa-1"})
        self.assertRedirects(r, reverse("estudar"), fetch_redirect_response=False)
        self.assertFalse(BloqueioLogin.objects.filter(usuario="lia").exists())

    def test_nome_inexistente_nao_ocupa_o_banco(self):
        from .models import BloqueioLogin

        self.errar(3, nome="ninguem")
        self.assertFalse(BloqueioLogin.objects.exists())


class ExcluirConta(TestCase):
    def setUp(self):
        self.u = User.objects.create_user("rui", password="senha-certa-1")
        Perfil.objects.create(user=self.u, nivel="2")
        Progresso.objects.create(user=self.u, nivel="2", dados={"cards": {"你好": {"b": 3, "t": 1}}})
        self.client.force_login(self.u)

    def test_senha_errada_nao_apaga(self):
        r = self.client.post(reverse("excluir_conta"), {"senha": "errada"})
        self.assertContains(r, "Senha incorreta")
        self.assertTrue(User.objects.filter(username="rui").exists())

    def test_apaga_conta_e_progresso(self):
        r = self.client.get(reverse("excluir_conta"))
        self.assertContains(r, "1 palavra vista")
        r = self.client.post(reverse("excluir_conta"), {"senha": "senha-certa-1"}, follow=True)
        self.assertContains(r, "foram apagados")
        self.assertFalse(User.objects.filter(username="rui").exists())
        self.assertEqual(Progresso.objects.count(), 0)
        self.assertEqual(Perfil.objects.count(), 0)
        self.assertEqual(self.client.get(reverse("estudar")).status_code, 302)  # saiu da conta

    def test_admin_nao_se_apaga_por_aqui(self):
        adm = User.objects.create_superuser("chefe", password="senha-certa-1")
        self.client.force_login(adm)
        r = self.client.post(reverse("excluir_conta"), {"senha": "senha-certa-1"})
        self.assertRedirects(r, reverse("conta"), fetch_redirect_response=False)
        self.assertTrue(User.objects.filter(username="chefe").exists())

    def test_cadastro_diz_o_que_e_guardado(self):
        self.client.logout()
        self.assertContains(self.client.get(reverse("cadastro")), "O que guardamos")


class Conversa(TestCase):
    """Ligação com a personagem: só quem foi liberado no /admin, com limite diário e sem gastar API nos testes."""

    def setUp(self):
        import os
        self._env = {k: os.environ.get(k) for k in ("CONVERSA_FALSO", "CONVERSA_LIMITE_DIA", "ANTHROPIC_API_KEY")}
        os.environ["CONVERSA_FALSO"] = "1"
        os.environ["CONVERSA_LIMITE_DIA"] = "3"
        os.environ.pop("ANTHROPIC_API_KEY", None)
        self.u = User.objects.create_user("lucas", password="dumpling88", first_name="Lucas")
        self.c = Client(enforce_csrf_checks=False)
        self.c.force_login(self.u)

    def tearDown(self):
        import os
        for k, v in self._env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v

    def liberar(self):
        p = Perfil.objects.get_or_create(user=self.u)[0]
        p.conversa = True
        p.save()

    def turno(self, **kw):
        body = {"lang": "zh", "kind": "user", "texto": "我今天去公司", "tema": "dia", "historico": []}
        body.update(kw)
        return self.c.post(reverse("conversa_turno"), json.dumps(body), content_type="application/json")

    def test_escondida_para_quem_nao_foi_liberado(self):
        self.assertEqual(self.c.get(reverse("conversa")).status_code, 404)
        self.assertEqual(self.turno().status_code, 403)
        self.assertNotContains(self.c.get(reverse("conta")), "Conversa</a>")

    def test_pagina_e_turno_para_quem_foi_liberado(self):
        self.liberar()
        r = self.c.get(reverse("conversa"))
        self.assertEqual(r.status_code, 200)
        self.assertContains(r, '"xiaoyu"')
        self.assertContains(r, 'id="b-cam"')
        d = self.turno(kind="inicio", texto="").json()
        self.assertTrue(d["fala"])
        self.assertTrue(d["pinyin"])
        d = self.turno(historico=[{"r": "ela", "t": "你好！"}]).json()
        self.assertIn("fatos", d)
        self.assertEqual(self.turno(lang="en").json()["pinyin"], "")

    def test_limite_diario(self):
        self.liberar()
        for _ in range(3):
            self.assertEqual(self.turno().status_code, 200)
        r = self.turno()
        self.assertEqual(r.status_code, 429)
        self.assertIn("limite", r.json()["erro"])

    def test_pedidos_invalidos(self):
        self.liberar()
        self.assertEqual(self.turno(lang="fr").status_code, 400)
        self.assertEqual(self.turno(texto="").status_code, 400)
        self.assertEqual(self.turno(kind="hack").status_code, 400)

    def test_perfil_memoria_e_fim(self):
        self.liberar()
        r = self.c.post(reverse("conversa_perfil"), json.dumps({"nivel_mandarim": "3", "nivel_ingles": "B1", "sobre_mim": "Gosto de futebol"}), content_type="application/json")
        self.assertEqual(r.status_code, 200)
        p = Perfil.objects.get(user=self.u)
        self.assertEqual((p.nivel_mandarim, p.nivel_ingles, p.sobre_mim), ("3", "B1", "Gosto de futebol"))
        self.c.post(reverse("conversa_perfil"), json.dumps({"nivel_mandarim": "9"}), content_type="application/json")
        self.assertEqual(Perfil.objects.get(user=self.u).nivel_mandarim, "3")
        d = self.c.post(reverse("conversa_fim"), json.dumps({"fatos": ["Tem um gato", "Trabalha com software", "Tem um gato"]}), content_type="application/json").json()
        self.assertEqual(d["memoria"], ["Tem um gato", "Trabalha com software"])
        d = self.c.post(reverse("conversa_memoria"), json.dumps({"apagar": 0}), content_type="application/json").json()
        self.assertEqual(d["memoria"], ["Trabalha com software"])
        d = self.c.post(reverse("conversa_memoria"), json.dumps({"apagar": "tudo"}), content_type="application/json").json()
        self.assertEqual(d["memoria"], [])

    def test_sem_chave_da_api_avisa(self):
        import os
        self.liberar()
        os.environ["CONVERSA_FALSO"] = "0"
        r = self.turno()
        self.assertEqual(r.status_code, 503)
        self.assertIn("ANTHROPIC_API_KEY", r.json()["erro"])
        # a fala que falhou não conta no limite do dia
        from .models import UsoConversa
        self.assertEqual(UsoConversa.objects.get(user=self.u).falas, 0)

    def test_mensagens_alternam_papeis(self):
        from . import ia
        msgs = ia.montar_mensagens(
            [{"r": "ela", "t": "你好"}, {"r": "eu", "t": "x", "k": "nao_entendi"}, {"r": "ela", "t": "你好！"}],
            "user", "我很好", "zh")
        papeis = [m["role"] for m in msgs]
        self.assertEqual(papeis, ["user", "assistant", "user", "assistant", "user"])
        self.assertIn("did not understand", msgs[2]["content"])

    def test_personagens_de_giria_so_a_partir_do_nivel(self):
        import os
        os.environ["CONVERSA_LIMITE_DIA"] = "20"
        self.liberar()
        # nível padrão: HSK 2 e A2
        self.assertEqual(self.turno(personagem="tangtang").status_code, 403)
        self.assertEqual(self.turno(personagem="kai", lang="en").status_code, 403)
        self.assertEqual(self.turno(personagem="dazhuang").status_code, 200)
        self.assertEqual(self.turno(personagem="eleanor", lang="en").json()["pinyin"], "")
        self.assertEqual(self.turno(personagem="batman").status_code, 400)
        Perfil.objects.filter(user=self.u).update(nivel_mandarim="3", nivel_ingles="B1")
        d = self.turno(personagem="tangtang").json()
        self.assertIn("giria", d)
        self.assertEqual(self.turno(personagem="kai", lang="en").status_code, 200)

    def test_prompt_de_cada_personagem(self):
        from . import ia
        for pid, p in ia.PERSONAGENS.items():
            nivel = "3" if p["lang"] == "zh" else "B1"
            s = ia.system_fala(pid, nivel, "Lucas", "sábado", "dia", "", "")
            self.assertIn(p["quem"][:20], s)
            self.assertNotIn("Video:", s)
        s = ia.system_fala("sam", "A2", "Lucas", "sábado", "dia", "", "", com_camera=True)
        self.assertIn("Never comment on body", s)

    def test_foto_da_camera(self):
        import base64
        self.liberar()
        jpeg = "data:image/jpeg;base64," + base64.b64encode(b"\xff\xd8\xff\xe0\x00\x10JFIF\x00" + b"\x00" * 40 + b"\xff\xd9").decode()
        d = self.turno(kind="inicio", texto="", imagem=jpeg, camera=True).json()
        self.assertIn("看到你", d["fala"])
        png = "data:image/png;base64," + base64.b64encode(b"\x89PNG\r\n\x1a\n").decode()
        self.assertEqual(self.turno(imagem=png).status_code, 400)
        self.assertEqual(self.turno(imagem="data:image/jpeg;base64,@@@").status_code, 400)
        self.assertEqual(self.turno(imagem="data:image/jpeg;base64," + base64.b64encode(b"GIF89a").decode()).status_code, 400)
        self.assertEqual(self.turno(imagem="data:image/jpeg;base64," + "A" * 700_000).status_code, 400)

    def test_foto_vai_so_na_ultima_mensagem(self):
        from . import ia
        msgs = ia.montar_mensagens([{"r": "ela", "t": "你好"}], "user", "我很好", "zh", "QUJD")
        self.assertIsInstance(msgs[0]["content"], str)
        bloco = msgs[-1]["content"]
        self.assertEqual(bloco[0]["type"], "image")
        self.assertEqual(bloco[0]["source"]["data"], "QUJD")
        self.assertIn("我很好", bloco[1]["text"])

    def _api(self, *respostas):
        """Simula a API do Claude devolvendo as respostas na ordem."""
        import io
        import os
        from unittest import mock
        os.environ["CONVERSA_FALSO"] = "0"
        os.environ["ANTHROPIC_API_KEY"] = "teste"
        corpos = []

        def falsa(req, timeout=None):
            corpos.append(json.loads(req.data))
            return io.BytesIO(json.dumps(respostas[len(corpos) - 1]).encode())
        return mock.patch("estudo.ia.urllib.request.urlopen", side_effect=falsa), corpos

    def test_ia_recusou_personagem_desconversa(self):
        self.liberar()
        patch, corpos = self._api({"stop_reason": "refusal", "content": [], "usage": {}})
        with patch:
            r = self.turno(texto="algo fora dos limites")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.json()["fora"])
        self.assertIn("不聊", r.json()["fala"])

    def test_resposta_cortada_tenta_de_novo(self):
        self.liberar()
        ok = {"fala": "Haha, cheeky! How was your day?", "pinyin": "", "traducao": "x", "correcao": "", "natural": "",
              "giria": "", "fatos": [], "fora": False}
        patch, corpos = self._api(
            {"stop_reason": "max_tokens", "content": [{"type": "text", "text": '{"fala": "Haha'}], "usage": {}},
            {"stop_reason": "end_turn", "content": [{"type": "text", "text": json.dumps(ok)}], "usage": {}})
        with patch:
            r = self.turno(personagem="jack", lang="en", texto="your name is crazy, are you a jacket?")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["fala"], ok["fala"])
        self.assertEqual([c["max_tokens"] for c in corpos], [1500, 3000])
        self.assertIn("Jokes, swearing and limits", corpos[0]["system"])
        self.assertIn("cheeky Aussie banter", corpos[0]["system"])

    def test_resposta_quebrada_duas_vezes_da_erro_sem_gastar_o_limite(self):
        from .models import UsoConversa
        self.liberar()
        ruim = {"stop_reason": "max_tokens", "content": [{"type": "text", "text": "{"}], "usage": {}}
        patch, corpos = self._api(ruim, ruim)
        with patch:
            r = self.turno()
        self.assertEqual(r.status_code, 502)
        self.assertEqual(UsoConversa.objects.get(user=self.u).falas, 0)


class Voz(TestCase):
    """Voz neural (Azure) de cada personagem, sem chamar o Azure de verdade."""

    def setUp(self):
        import os
        self._env = {k: os.environ.get(k) for k in ("AZURE_SPEECH_KEY", "AZURE_SPEECH_REGION", "CONVERSA_VOZ_LIMITE_DIA")}
        os.environ["AZURE_SPEECH_KEY"] = "teste"
        os.environ["AZURE_SPEECH_REGION"] = "eastus"
        os.environ["CONVERSA_VOZ_LIMITE_DIA"] = "40"
        self.u = User.objects.create_user("lucas", password="dumpling88")
        p = Perfil.objects.get_or_create(user=self.u)[0]
        p.conversa = True
        p.save()
        self.c = Client()
        self.c.force_login(self.u)

    def tearDown(self):
        import os
        for k, v in self._env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v

    def voz(self, **kw):
        body = {"personagem": "dazhuang", "texto": "哈哈，你好！", "devagar": False}
        body.update(kw)
        return self.c.post(reverse("conversa_voz"), json.dumps(body), content_type="application/json")

    def azure(self, *codigos):
        """Simula o Azure: cada pedido responde com o próximo código (200 = MP3)."""
        import io
        import urllib.error
        from unittest import mock
        pedidos = []

        def falsa(req, timeout=None):
            pedidos.append(req)
            cod = codigos[len(pedidos) - 1]
            if cod != 200:
                raise urllib.error.HTTPError(req.full_url, cod, "erro", {}, io.BytesIO(b""))
            return io.BytesIO(b"ID3mp3falso")
        return mock.patch("estudo.voz.urllib.request.urlopen", side_effect=falsa), pedidos

    def test_cada_personagem_tem_uma_voz_diferente(self):
        from . import ia, voz
        self.assertEqual(set(voz.VOZES), set(ia.PERSONAGENS))
        self.assertEqual(len({v[0] for v in voz.VOZES.values()}), len(voz.VOZES))

    def test_devolve_mp3_com_a_voz_certa(self):
        patch, pedidos = self.azure(200)
        with patch:
            r = self.voz(texto="你好 <b>&")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r["Content-Type"], "audio/mpeg")
        self.assertEqual(r.content, b"ID3mp3falso")
        corpo = pedidos[0].data.decode()
        self.assertIn('name="zh-CN-YunjianNeural"', corpo)
        self.assertIn('rate="-20%"', corpo)          # HSK 2: mais devagar
        self.assertIn("你好 &lt;b&gt;&amp;", corpo)   # texto escapado no SSML
        self.assertTrue(pedidos[0].full_url.startswith("https://eastus.tts.speech.microsoft.com/"))

    def test_voz_reserva_e_devagar(self):
        patch, pedidos = self.azure(400, 200)
        with patch:
            r = self.voz(personagem="wang", devagar=True)
        self.assertEqual(r.status_code, 200)
        self.assertIn("YunzeNeural", pedidos[0].data.decode())
        self.assertIn("YunyangNeural", pedidos[1].data.decode())
        self.assertIn('rate="-50%"', pedidos[1].data.decode())

    def test_limite_de_caracteres_e_erros(self):
        from .models import UsoConversa
        patch, _ = self.azure(200, 200, 403)
        with patch:
            self.assertEqual(self.voz(texto="a" * 30).status_code, 200)
            self.assertEqual(self.voz(texto="b" * 30).status_code, 429)   # passaria de 40 no dia
            self.assertEqual(self.voz(texto="c" * 5).status_code, 200)
            self.assertEqual(self.voz(texto="d" * 3).status_code, 503)    # chave recusada: não conta
        self.assertEqual(UsoConversa.objects.get(user=self.u).voz_caracteres, 35)
        self.assertEqual(self.voz(personagem="kai").status_code, 403)          # travado no A2
        self.assertEqual(self.voz(personagem="batman").status_code, 400)

    def test_sem_azure_configurado(self):
        import os
        os.environ.pop("AZURE_SPEECH_KEY")
        self.assertEqual(self.voz().status_code, 503)
        self.assertContains(self.c.get(reverse("conversa")), '"voz": false')
