# Via Solar 3.0 — Rota Solar

Jogo de direção arcade 3D para navegador, em português. Dirija e caminhe pela Orla Solar, personalize seu personagem e um dos seis carros ou dispute corridas contra até 15 rivais controlados pelo jogo.

![Carro no estacionamento da Orla Solar ao pôr do sol](capturas/v3/orla.jpg)

[Lobby](capturas/v3/lobby.jpg) · [Corrida](capturas/v3/largada.jpg) · [Visão do cockpit](capturas/v3/cockpit.jpg) · [Controles no celular](capturas/v3/celular.jpg) · [Comparador gráfico](capturas/v3/reflexo.jpg)

## Como jogar

Instale o Node.js 22.18 ou superior e use um navegador com WebGL 2 e aceleração gráfica. Rode os comandos na pasta do projeto.

```sh
npm ci
npm run dev
```

Abra o endereço que aparecer no terminal. Se o PowerShell bloquear o comando `npm`, use `npm.cmd`.

- **Jogar** abre a Orla Solar com o carro selecionado parado no estacionamento. Explore o Centro Solar, a Praça das Palmeiras, a Marina do Farol e a Vila Mirante. Oito carros circulam pela área, respeitam os semáforos e freiam quando há um veículo à frente.
- **Volta do Farol** é uma prova opcional de duas voltas na Orla. Aceite com Enter, direcional para cima ou toque no convite. Dispense com X, direcional para baixo ou × e volte a encontrá-la na pausa. O trânsito retorna quando você sai da prova. Compare os três setores com sua melhor tentativa no mesmo carro.
- **Rota Solar** tem seis desafios disponíveis desde o início. A sequência passa pela Orla, a ponte da Baía, o duelo na chuva em Neon, os cotovelos da Serra e duas provas no Vale. Cada meta cumprida recebe uma marca no menu.
- **Garagem** permite selecionar e testar qualquer um dos seis carros desde o início. Escolha a cor, o acabamento e as rodas antes de selecionar o seu carro.
- **Corridas** reúne provas com escolha de carro, mapa, traçado, sentido, horário, clima e trânsito. Para explorar outro mapa livremente, clique no nome do mapa no lobby.
- **Ajustes** reúne câmera, assistência de direção, som, controles de toque e os níveis gráficos Automática, Leve, Equilibrada e Alta. **Comparar gráficos** permite inspecionar efeitos como sombras, reflexo planar e iluminação.

### A pé na Orla Solar

Abra **Personagem** no lobby ou visite a **Loja Brisa** na Orla. Escolha Solar, Brisa, Asfalto, Rali, Neon ou Viajante e ajuste rosto, sobrancelhas, barba, pele, cabelo, roupas, calçado, acessórios, altura e porte. A sétima opção, **Oni do Eclipse**, já vem liberada e permite mudar as cores das placas e dos metais da armadura. Arraste a prévia para girar. **Salvar** grava a aparência neste navegador. **Cancelar** descarta o rascunho. A aparência usa a chave local `solar-avatar` e não altera os atributos dos carros ou os recordes.

Escolha **Jogar**, pare o carro e pressione **T**. Se uma porta estiver bloqueada, o motorista tenta usar o outro lado. O Café Oca fica atrás do estacionamento. Vire a câmera ou caminhe para trás com **S**. Atravesse a entrada e use **T** perto do balcão. Para dirigir de novo, volte à lateral do carro e use **T**. O carro permanece onde você o deixou durante a sessão.

| Lugar | O que fazer |
| --- | --- |
| Café Oca | Pedir um café, conversar e usar o assento da mesa perto da entrada |
| Sorveteria Mira | Escolher uma casquinha de morango, chocolate ou manga |
| Loja Brisa | Abrir o editor de personagem no balcão |
| Oficina Solar | Preparar a mecânica e o visual do carro estacionado, simular o desempenho e guardar acertos |
| Mercado do Farol | Examinar produtos junto às prateleiras e conversar no caixa |
| Centro do Farol | Consultar o guia e marcar um destino no minimapa |

### Passeios nos novos bairros

Abra o **Guia da Orla** com **M**, pelo minimapa ou pelo botão de seleção do controle. Escolha o bairro e um destino. A linha laranja acompanha as ruas enquanto você dirige. Estacione perto do destino e saia do carro para ver o trecho a pé. Use **T**, o direcional esquerdo ou o botão de interação na tela. No guia, **Localizar meu carro** aponta para onde você estacionou.

Para a primeira entrega, siga a avenida do estacionamento em direção à **Praça das Palmeiras**, passando pelo Centro. A **Padaria Aurora** fica na praça da fonte. Aceite o pacote no balcão, saia pela porta e siga até a barbearia do outro lado da fonte. Fale com Léo e confirme a entrega. Use **Abandonar passeio** no guia para cancelar uma entrega ou um circuito antes de voltar ao carro.

| Bairro | O que fazer |
| --- | --- |
| Praça das Palmeiras | Peça um lanche na **Padaria Aurora** e sente à direita. Experimente um corte ou as cores do Oni na **Barbearia Linha Solar**. Sente no **Restaurante Maré Mansa** para escolher o prato. Procure três textos nas estantes da **Livraria Horizonte**. |
| Marina do Farol | Leve um pedido da **Peixaria Porto Vivo** à **Pousada Sol Nascente**. Marque o píer e espere a boia afundar para puxar a linha. Observe os três cardumes no **Aquário da Enseada** e monte um cartão no **Artesanato das Ondas**. |
| Vila Mirante | Assista ao curta no **Cinema Luz da Orla**. Desvie dos carros com as setas no **Fliperama Voltagem**. Descubra as três obras da **Galeria das Marés**. Na **Esportes Vento Sul**, troque de roupa, faça uma entrega ou percorra os cinco pontos até o mirante, com ou sem cronômetro. |

Em **Fotos**, marque um dos seis pontos. No local, enquadre o marco com a câmera e use a interação para fotografar. Você pode exportar o JPG. As miniaturas, visitas, conclusões, cartões e recordes de atividades ficam na chave local `solar-orla-v1`. Passeios em andamento valem para a sessão atual.

A Orla tem 180 moradores cadastrados. Os níveis Leve, Equilibrada e Alta mantêm 16, 28 e 44 pessoas na simulação, contando atendentes e clientes. O nível Automática ajusta a quantidade conforme o desempenho. A exploração a pé fica disponível na Orla fora das provas. Ao iniciar uma corrida, o jogo desativa os pedestres.

### Jogar offline

Execute `npm run build` depois de instalar as dependências e abra `dist/index.html` no navegador. O atalho `index.html` da raiz também funciona depois do build.

## Controles

| Ação | Teclado |
| --- | --- |
| Sair, entrar no carro ou interagir | T |
| Andar, correr e pular | WASD ou setas, Shift e Espaço |
| Olhar, ajustar distância e centralizar a pé | Arraste, roda do mouse e C |
| Voltar ao último ponto seguro a pé | R |
| Acelerar | W ou ↑ |
| Frear e, depois de parar, engatar a ré | Segure S ou ↓ |
| Virar | A e D ou ← e → |
| Usar o freio de mão | Espaço |
| Usar nitro | Acelere e segure Shift acima de 22 km/h |
| Reposicionar o carro | R |
| Garagem no estacionamento | G |
| Pausar ou continuar | Esc |
| Alternar câmera | C |
| Olhar para trás | Segure V |
| Faróis e buzina | F e H |
| Abrir o guia na Orla ou ampliar o minimapa nas provas | M |
| Reduzir ou subir marcha | Q e E com câmbio manual |

No carro na Orla Solar, **R** volta ao estacionamento. Durante uma prova, volta ao último ponto validado e mantém o cronômetro. As câmeras são Perseguição, Panorâmica, Cockpit, Capô e Para-choque. Arraste a câmera externa para olhar ao redor.

- **A pé no celular**, use o botão de ação, mova o disco até a borda para correr e arraste com outro dedo para olhar.
- **A pé no controle**, use o direcional para a esquerda para entrar, sair e interagir. O analógico esquerdo move, o direito controla a câmera, RT corre, A pula, Y centraliza e B reposiciona.
- **Celular** usa pedais e setas de toque. Em **Ajustes → Controles de toque**, você também pode escolher volante virtual ou inclinação, conforme o suporte do navegador.
- **Controle no padrão Xbox** usa o analógico esquerdo para virar, RT para acelerar, LT para frear, A para o freio de mão, B para reset, X para olhar para trás, Y para trocar de câmera, LB e RB para marchas, R3 para nitro e Start para pausa. Nos menus, use o direcional para navegar e ajustar valores, A para confirmar e B para voltar. O navegador precisa oferecer suporte à Gamepad API.

## Mapas e provas

| Mapa | Principal | Curto | Alta velocidade | Técnico |
| --- | ---: | ---: | ---: | ---: |
| [Baía Solar](capturas/v3/baia.jpg) | 9,52 km | 3,85 km | 8,46 km | 5,65 km |
| [Serra Dourada](capturas/v3/serra.jpg) | 11,24 km | 5,56 km | 7,97 km | 8,92 km |
| [Neon Metropolis](capturas/v3/neon.jpg) | 13,29 km | 5,90 km | 11,85 km | 7,65 km |
| [Vale do Gelo](capturas/v3/vale-do-gelo.jpg) | 6,44 km | 2,23 km | 5,41 km | 6,65 km |

Os quatro traçados do Vale se chamam Misto alpino, Volta do lago, Travessia de gelo e Bosque técnico, na ordem da tabela.

No **Vale do Gelo**, siga as balizas laranja até o mirante do lago. Os trechos azuis do traçado indicam gelo polido. Freie antes deles e corrija o volante aos poucos. A neve compactada oferece mais tração que o gelo, e o asfalto tratado oferece a melhor frenagem. Experimente o Atlas R para comparar a tração integral com a do Solar GT. O mapa abre ao pôr do sol com neve caindo. Para mudar a visibilidade, ajuste **Clima** na seleção.

| Modalidade | Objetivo |
| --- | --- |
| Corrida rápida | Disputar uma volta com largada em grupo |
| Circuito | Completar de 1 a 10 voltas passando pelos checkpoints em ordem |
| Ponto a ponto | Completar um sprint por 76% do traçado |
| Contra o relógio | Superar a melhor volta e dirigir contra o fantasma |
| Drift | Somar pontos encadeando derrapagens |
| Campeonato | Disputar três etapas e somar pontos na classificação geral |

Em **Equilibrado**, os rivais usam a mecânica do carro escolhido pelo jogador. Em **Original**, cada veículo usa sua ficha. No Especialista, se todos os sorteados tiverem velocidade máxima inferior à sua, um rival entra com o mesmo modelo que você. O Campeonato mantém sua escalação. A classificação aparece na chegada, e **Ver chegada** mostra o replay dos últimos segundos.

Os rivais planejam o traçado das curvas e a frenagem conforme o piso, o relevo e o carro. No **Especialista**, reagem mais rápido e aproveitam melhor as saídas de curva. A dificuldade é independente do estilo de cada piloto. Os desafios da **Rota Solar** usam o nível Normal.

### Preparar o carro na Oficina Solar

Na exploração livre da Orla, estacione, saia do carro e entre na **Oficina Solar**. Se precisar de orientação, marque o estabelecimento no Centro do Farol. Diante do mecânico, pressione **T**, use a seta esquerda do controle ou toque em **Personalizar carro**. O atendimento pausa a simulação. As peças já estão liberadas nos seis carros.

- Em **Motor**, arraste **Potência desejada** para combinar componentes e regular a ECU automaticamente. Também dá para ajustar as peças à mão. O Eclipse S tem motores elétricos, controlador, refrigeração e redução única.
- Experimente **Rua esportiva**, **Pista**, **Drift**, **Arrancada**, **Neve e gelo** ou **Preparação extrema**. Cada acerto combina ajustes de motor, transmissão e chassi. Uma relação final acima de 100% encurta as marchas. Pneus semisslick favorecem o asfalto seco e os de neve ajudam no Vale do Gelo.
- Use **Simular em reta seca** ao fim de uma aba para comparar fábrica, configuração atual e prévia. A simulação longitudinal usa piso plano, câmbio automático e ABS a 120 Hz. Os tempos e as distâncias refletem a física arcade. A velocidade com nitro é medida em uma segunda aceleração a partir da final sem nitro.
- Em **Configurações salvas**, dê um nome e guarde até oito acertos por carro. **Aplicar preparação** grava a lista e instala a prévia. **Cancelar** ou **Esc** descarta a visita. **Restaurar original** repõe mecânica e visual de fábrica na prévia. O carro continua onde você estacionou.
- As corridas usam a preparação instalada e respeitam a regra de nitro. No modo **Equilibrado**, os rivais recebem a mesma mecânica. O trânsito da cidade usa carros de fábrica. Cada configuração mecânica tem recordes e fantasmas próprios. Mudar somente o acabamento, a pintura e outros detalhes cosméticos preserva essas marcas.

A preparação usa dados versionados dentro de `solar-profile`. Perfis anteriores começam com mecânica original. Para repetir os testes de preparação e as medições do Solar GT, execute `node tests/tuning.mjs`.

O acelerador e os freios respondem mais rápido nos seis carros. Uma raspada leve preserva o embalo. Batidas fortes e contato prolongado com a parede reduzem a velocidade, e o nitro fica suspenso se você continuar pressionando a barreira.

O jogo guarda o carro selecionado, a personalização, as configurações, os recordes e os fantasmas no armazenamento local. A versão 5 do perfil mantém tempos e fantasmas das versões 3 e 4 separados das provas com a nova física. Consulte os tempos antigos em **Rota Solar → Marcas anteriores**. O progresso é separado por origem do site e perfil do navegador. Ao abrir o jogo por arquivo, a persistência depende do navegador.

## Desenvolvimento e hospedagem

```sh
npm test
npm run build
npm run preview
```

O projeto usa TypeScript, Three.js e Vite. A física atualiza a 120 Hz. Carros, cenários, personagens, animações e texturas são gerados pelo jogo.

| Arquivo | Responsabilidade |
| --- | --- |
| [src/main.ts](src/main.ts) | Controles, menus e loop de jogo |
| [src/road.ts](src/road.ts) e [src/vehicle.ts](src/vehicle.ts) | Provas, rivais, física e colisões |
| [src/orla.ts](src/orla.ts) e [src/orla-traffic.ts](src/orla-traffic.ts) | Ruas da Orla Solar e direção dos carros de trânsito |
| [src/walk.ts](src/walk.ts) e [src/pedestrians.ts](src/pedestrians.ts) | Controle a pé, embarque e circulação da população |
| [src/district.ts](src/district.ts) e [src/shops.ts](src/shops.ts) | Estabelecimentos, superfícies e colisões |
| [src/editor.ts](src/editor.ts) e [src/look.ts](src/look.ts) | Editor e persistência da aparência |
| [src/human.ts](src/human.ts) e [src/people-view.ts](src/people-view.ts) | Esqueleto, animação, câmera e níveis de detalhe |
| [src/winter.ts](src/winter.ts) e [src/alpine.ts](src/alpine.ts) | Relevo, superfícies e cenário do Vale do Gelo |
| [src/motion.ts](src/motion.ts) | Interpolação visual entre os passos da física e resposta do analógico |
| [src/view.ts](src/view.ts) e [src/environment.ts](src/environment.ts) | Renderização, câmeras, iluminação e reflexos |

Os testes cobrem os quatro mapas nos dois sentidos, a frenagem em diferentes pisos, a direção, as colisões, as regras de corrida e o trânsito da Orla Solar. Use `node tests/people.mjs` para testar a movimentação a pé, as transições dos seis carros, as interações e a população. Use `node tests/city.mjs` para verificar a expansão da Orla, os trajetos, os moradores e o isolamento da Volta do Farol. Para repetir as medições de desempenho dos carros, rode `node tests/speed.mjs`. Os [resultados históricos das simulações de rivais](capturas/v3/corridas.csv) estão no repositório.

Rode `node tests/specialist.mjs --all` para comparar os quatro níveis no Misto alpino e simular 96 corridas no Vale do Gelo. O teste combina quatro traçados, os dois sentidos, três carros, os modos Equilibrado e Original e o nitro ligado ou desligado.

Para publicar o jogo em um serviço de hospedagem estática, envie o conteúdo de `dist/` após rodar o build. A versão compilada funciona na raiz do site ou em uma subpasta. O build incorpora o JavaScript, o CSS e os recursos necessários no HTML e pode ser regenerado com as versões do `package-lock.json`.

## Avisos de terceiros

O build inclui os avisos do [Three.js r170 (MIT)](public/THREE-LICENSE.txt) e da [fonte Inter (SIL Open Font License 1.1)](public/INTER-LICENSE.txt).
