// Lições curtas do Estudo (texto fixo do próprio app).
export const LESSONS = [
  { t: '1. A ideia central: tensão e repouso', open: true, h: `
    <p>Toda música tem uma nota-casa, a <b>tônica</b>. É onde a música “descansa”. Os outros acordes criam movimento: uns afastam da casa, outros puxam de volta.</p>
    <p>Tirar de ouvido é descobrir <b>qual é a casa</b> e <b>como a música sai dela e volta</b>. O resto é tentar poucas opções, e não 100 acordes diferentes.</p>` },
  { t: '2. Notas, semitons e a escala maior', h: `
    <p>Entre duas notas vizinhas há <b>1 semitom</b> (uma casa no violão). Dois semitons formam um <b>tom</b>.</p>
    <p>A escala maior segue sempre a mesma receita: <b>tom, tom, semitom, tom, tom, tom, semitom</b>. Em Dó maior dá Dó Ré Mi Fá Sol Lá Si, sem sustenidos nem bemóis. Cada nota é um <b>grau</b>, de 1 a 7.</p>
    <p>A escala menor natural é a receita <b>tom, semitom, tom, tom, semitom, tom, tom</b>. Use a seção Escalas deste Estudo, com “Subindo”, e compare maior e menor.</p>` },
  { t: '3. Campo harmônico: os acordes da família', h: `
    <p>Se você monta um acorde em cada grau da escala, nascem <b>7 acordes que combinam entre si</b>. É o campo harmônico.</p>
    <p>No tom maior: <b>I maior, ii menor, iii menor, IV maior, V maior, vi menor, vii diminuto</b>. Letra maiúscula = maior, minúscula = menor.</p>
    <p>Quase toda música simples usa só esses. Ao tirar uma música, você escolhe entre 6 ou 7 candidatos, não entre todos os acordes que existem.</p>` },
  { t: '4. Três funções: casa, caminho e tensão', h: `
    <p><b>Tônica (azul)</b>: I, vi, iii. É o repouso, a sensação de “cheguei”.</p>
    <p><b>Subdominante (âmbar)</b>: IV, ii. Afasta da casa; soa aberto e leve.</p>
    <p><b>Dominante (rosa)</b>: V, vii°. É a tensão: o ouvido pede para voltar à tônica.</p>
    <p>O caminho mais comum é <b>casa → caminho → tensão → casa</b>. Em Dó maior: C → F → G → C. Cada acorde da música cumpre uma dessas funções, e isso ajuda a adivinhar o próximo.</p>` },
  { t: '5. Ciclo das quintas e das quartas', h: `
    <p>Coloque as 12 notas em círculo, <b>de quinta em quinta</b>: Dó, Sol, Ré, Lá... Você ganha um mapa.</p>
    <p>No sentido <b>horário</b> sobe-se uma quinta (Dó → Sol). No <b>anti-horário</b> sobe-se uma quarta (Dó → Fá). É o mesmo círculo lido em sentidos opostos: por isso “ciclo das quintas” e “ciclo das quartas”.</p>
    <p><b>Os vizinhos são a família.</b> Escolha um tom: ele e seus dois vizinhos (IV à esquerda, V à direita) são os acordes maiores do campo. Os menores relativos, no anel de dentro, completam: ii, vi e iii. Veja as cores no Ciclo de 5ªs: azul é tônica, âmbar é subdominante e rosa é dominante.</p>
    <p>A armadura (quantidade de ♯ ou ♭) aumenta um por passo: Sol tem 1♯, Ré tem 2♯. Para o outro lado: Fá tem 1♭, Si♭ tem 2♭.</p>
    <p><b>A música gosta de “cair de quinta”</b>: V → I, ii → V, vi → ii. A raiz desce uma quinta (ou sobe uma quarta). Quando ouvir um acorde de tensão, espere o acorde seguinte ser o vizinho dele no ciclo.</p>` },
  { t: '6. Relativa menor: o “primo triste”', h: `
    <p>Todo tom maior tem um menor com <b>as mesmas notas</b>: ele começa no grau vi. Dó maior e Lá menor usam as mesmas 7 notas.</p>
    <p>Se a música soa triste mas só usa C, Dm, Em, F, G e Am, o centro provavelmente é <b>Lá menor</b> e não Dó. Descubra onde ela descansa: se é no Am, é menor.</p>
    <p>No menor, o V costuma virar maior (E7 em Lá menor) para a volta à tônica ficar mais forte.</p>` },
  { t: '7. Cada grau tem um “rosto”', h: `
    <ul>
      <li><b>I</b>: casa, descanso total.</li>
      <li><b>ii</b>: suave, preparando alguma coisa.</li>
      <li><b>iii</b>: meio sombrio e indefinido.</li>
      <li><b>IV</b>: aberto, esperançoso (o “amém” das igrejas).</li>
      <li><b>V</b>: tensão, como uma pergunta no ar.</li>
      <li><b>vi</b>: triste, emotivo.</li>
      <li><b>vii°</b>: instável, nervoso.</li>
    </ul>
    <p>Toque nos acordes da seção Campo harmônico e tente sentir o rosto de cada um.</p>` },
  { t: '8. Passo a passo para tirar de ouvido', h: `
    <ol>
      <li><b>Ouça a música inteira</b> duas ou três vezes, sem pegar o instrumento. Bata o ritmo no joelho.</li>
      <li><b>Ache a tônica</b>: cantarole a nota onde a música descansa (quase sempre o último acorde). Confira no Afinador.</li>
      <li><b>Maior ou menor?</b> Alegre e claro ou sombrio? Isso define a tonalidade (e a relativa).</li>
      <li><b>Ache o baixo</b> de cada acorde: é quase sempre a raiz. Descubra qual é a nota mais grave e quanto ela sobe ou desce.</li>
      <li><b>Confira no Campo harmônico</b>: em Dó maior os candidatos são C, Dm, Em, F, G, Am e Bdim. Se aparecer um acorde fora da lista, é um “empréstimo” ou um dominante que prepara o próximo.</li>
      <li><b>Use o ciclo</b>: depois de um acorde de tensão (V, V7), espere a casa. Depois do vi, espere ii ou IV.</li>
      <li><b>Teste e ajuste</b>: toque junto. Se soar “azedo”, troque por um vizinho do campo e escute de novo.</li>
    </ol>` },
  { t: '9. Como treinar (use as outras abas)', h: `
    <ul>
      <li><b>Treino &gt; Intervalo e Nota</b>: ensina o ouvido a medir distâncias entre notas.</li>
      <li><b>Treino &gt; Acorde, Desafio, Formação e Posição</b>: reconhece maior, menor, sétima, outros tipos e inversões.</li>
      <li><b>Aba Acordes</b>: veja e ouça como cada acorde é montado, nota por nota, no violão, na guitarra e no teclado.</li>
      <li><b>Campo harmônico &gt; Progressões</b>: ouça os caminhos mais comuns em vários tons, até reconhecer o “desenho”.</li>
    </ul>` },
];
