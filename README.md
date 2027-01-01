# Via Solar 3.0

Via Solar é um jogo de direção arcade em 3D, feito para navegador. Você começa no estacionamento da **Orla Solar**. Dá para sair dirigindo pela cidade, estacionar e explorar a pé ou escolher uma corrida no menu.

[Como jogar](#como-jogar) · [Controles](#controles) · [Explore a Orla](#explore-a-orla) · [Corridas](#corridas) · [Desenvolvimento](#desenvolvimento)

## Como jogar

Você precisa do **Node.js 22.18 ou superior** e de um navegador com **WebGL 2**. Rode estes comandos na pasta do projeto.

```sh
npm ci
npm run dev
```

Abra o endereço mostrado no terminal e clique em **Jogar**. Se o PowerShell bloquear o comando `npm`, use `npm.cmd`.

**Para jogar offline**, rode `npm run build` depois de instalar as dependências e abra `dist/index.html` no navegador.

## Controles

| Ação | Teclado e mouse |
| --- | --- |
| Acelerar, frear e virar | **WASD** ou **setas**. Segure **S** depois de parar para dar ré. |
| Freio de mão | **Espaço** |
| Nitro | **Shift** enquanto acelera acima de 22 km/h |
| Sair do carro, entrar ou interagir | **T** com o carro parado ou perto de uma porta ou balcão |
| Andar, correr e pular | **WASD** ou **setas**, **Shift** e **Espaço** |
| Olhar ao redor | Arraste com o mouse. A roda ajusta a distância da câmera a pé. |
| Câmera | **C** troca a visão no carro ou centraliza a câmera a pé. Segure **V** para olhar para trás no carro. |
| Guia da Orla | **M** ou clique no minimapa |
| Reposicionar e pausar | **R** e **Esc** |

No **celular**, use os botões de toque. A pé, empurre o disco até a borda para correr e arraste com o outro dedo para olhar. No **controle**, use o analógico esquerdo para mover, o direcional esquerdo para interagir e **RT** e **LT** para acelerar e frear. O controle depende do suporte do navegador à Gamepad API.

<details>
<summary>Outros comandos</summary>

- **Teclado** — **F** liga os faróis, **H** buzina, **G** abre a garagem no estacionamento e **Q/E** trocam as marchas no câmbio manual.
- **Controle** — **A** usa o freio de mão ou pula a pé, **Y** troca a câmera ou centraliza a visão a pé, **B** reposiciona, **R3** usa nitro e **Start** pausa. No carro, **X** olha para trás e **LB/RB** trocam as marchas.
- Durante uma corrida, **R** volta ao último checkpoint validado e o cronômetro continua. Na Orla, **R** leva o carro ao estacionamento ou leva o personagem ao último ponto seguro quando está a pé.

</details>

## Explore a Orla

Abra o **Guia da Orla** com **M** e escolha um lugar. A linha laranja indica o caminho. Ao sair do carro, o guia passa a mostrar o trajeto a pé. Use **Localizar meu carro** quando quiser voltar.

| Bairro | O que fazer |
| --- | --- |
| **Centro Solar** | Tome café no Oca, escolha um sorvete na Mira, mude o visual na Loja Brisa ou prepare o carro na Oficina Solar. |
| **Praça das Palmeiras** | Faça uma entrega da Padaria Aurora à Barbearia Linha Solar, almoce no Maré Mansa ou procure histórias na Livraria Horizonte. |
| **Marina do Farol** | Pesque no píer, leve uma encomenda da peixaria à pousada, visite o aquário ou monte um cartão no artesanato. |
| **Vila Mirante** | Veja o curta no cinema, jogue no fliperama, explore a galeria ou faça o circuito a pé até o mirante. |

Para a primeira entrega, marque a **Padaria Aurora** no guia. Aceite o pacote no balcão e leve até **Léo**, na barbearia do outro lado da fonte. O guia também indica seis pontos de fotografia.

### Personalize o carro e o personagem

Os **seis carros** estão liberados na Garagem. Lá você pode mudar a cor, o acabamento e as rodas. Para ajustar motor, câmbio, freios e suspensão, estacione perto da **Oficina Solar**, entre a pé e fale com o mecânico. Use **Simular em reta seca** para comparar os acertos antes de aplicar.

Escolha a aparência em **Personagem**, no lobby, ou na **Loja Brisa**. A **Barbearia Linha Solar** permite mudar cabelo e barba ou, com o **Oni do Eclipse**, ajustar o acabamento da armadura. O progresso, os recordes e as personalizações ficam salvos neste navegador.

## Corridas

A **Volta do Farol** é um contra o relógio de duas voltas na Orla. Aceite o convite no estacionamento para tentar bater seu tempo. A **Rota Solar** tem seis desafios que passam pela Orla e pelos quatro mapas de corrida.

| Mapa | O que esperar |
| --- | --- |
| **Baía Solar** | Avenidas, litoral e um trecho de ponte. |
| **Serra Dourada** | Relevo, curvas encadeadas e cotovelos. |
| **Neon Metropolis** | Ruas iluminadas por letreiros, com chuva leve e reflexos no asfalto. |
| **Vale do Gelo** | Neve, gelo polido e trechos de asfalto tratado. Freie antes de chegar ao gelo. |

Em **Corridas**, clique na imagem da pista e escolha a modalidade, o carro, o percurso, a dificuldade e o horário. Cada pista já vem com o clima definido.

A **Corrida rápida** dura uma volta e o **Circuito** dura duas. Em **Ponto a ponto**, a chegada fica antes do fim da volta. Para correr sozinho, escolha **Contra o relógio** ou **Drift**. A dificuldade só aparece quando há rivais.

No **Campeonato**, cada etapa tem pista, percurso e horário definidos. Se você já começou um campeonato, pode continuar com o mesmo carro, os mesmos rivais e a pontuação que conquistou.

## Desenvolvimento

O jogo usa **TypeScript**, **Three.js** e **Vite**. A física roda a 120 Hz. Para navegar pelo projeto, comece pelos [controles e menus](src/main.ts), pela [física dos carros](src/vehicle.ts), pelas [ruas da Orla](src/orla.ts) ou pela [renderização e câmera](src/view.ts).

```sh
npm test
npm run build
npm run preview
```

`npm test` roda as simulações e verifica física, corridas, trânsito, controles a pé e navegação na Orla. Para hospedar, envie o conteúdo de `dist/` para um serviço de arquivos estáticos.

O build inclui os avisos do [Three.js (MIT)](public/THREE-LICENSE.txt) e da [fonte Inter (SIL Open Font License 1.1)](public/INTER-LICENSE.txt).
