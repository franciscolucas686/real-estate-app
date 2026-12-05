/**
 * O basemap dos mapas do app, numa definição só.
 *
 * A URL ficava duplicada em `features/properties/components/property-map.tsx` e
 * em `features/properties/components/form/location-picker-overlay.tsx`, e a
 * duplicação cobrou o preço na primeira vez que importou: quando o CARTO passou
 * a exigir chave (set/2026), corrigir um lado deixaria o outro — o seletor de
 * localização do formulário, que é justamente a tela onde a coordenada do
 * imóvel é marcada — servindo o tile de aviso.
 */

/**
 * Chave do CARTO Basemaps, **por ambiente**.
 *
 * São duas chaves, restritas a hosts diferentes no painel do CARTO: a de
 * produção serve `francinegestoraimobiliaria.com` e o `www`; a de
 * desenvolvimento serve `localhost`. Cada uma recebe 403 no host da outra
 * (verificado nas duas direções), e é isso que obriga o valor a vir de um
 * `.env.*` em vez de uma constante: ele é a única coisa deste módulo que muda
 * de ambiente.
 *
 * O `VITE_` não é descuido. A chave **não é segredo**: viaja na URL de todo
 * tile, então está no DevTools de qualquer visitante, e o Vite embute o literal
 * no bundle em tempo de build — uma constante no código sairia igual. É o
 * oposto do `VITE_ADMIN_SECRET`, que saiu deste projeto por ser credencial que
 * o navegador nunca precisou ver; a linha que separa os dois é essa. Quem
 * protege esta chave é a restrição de host, não a ocultação, e por isso a de
 * produção é commitada em `.env.production` junto das outras não-secretas, e a
 * de dev fica no `.env.example` (também commitado) como valor pronto para quem
 * clona.
 *
 * `||` e não `??`, pelo mesmo motivo do `API_BASE` em `api-client.ts`: a forma
 * de desligar uma variável num `.env` é deixá-la vazia, então vazia precisa
 * significar o mesmo que ausente.
 *
 * Rotacionar é emitir outra em carto.com/basemaps/apikey e trocar o `.env` do
 * ambiente afetado. Consumo e restrições vivem no painel, acessado por link de
 * e-mail — perder o e-mail cadastrado é perder o controle das duas chaves.
 */
const CARTO_API_KEY = import.meta.env.VITE_CARTO_BASEMAP_KEY || '';

// `MODE === 'development'`, não `DEV`. `DEV` é verdadeiro em qualquer modo que não
// seja produção, o Vitest roda em `MODE === 'test'` e não carrega `.env.development`
// — então com `DEV` este aviso disparava em toda execução da suíte, falando de um
// arquivo que não tem nada a ver com testes. O destinatário da mensagem é quem rodou
// `npm run dev`.
if (import.meta.env.MODE === 'development' && !CARTO_API_KEY) {
  // A falha é silenciosa do lado da rede: sem chave o CARTO responde **200** com
  // um tile de aviso de 2049 bytes, então não há erro no Network para seguir — o
  // mapa simplesmente vira o recado "API KEY REQUIRED". Nomear a variável aqui é
  // o que liga o sintoma à causa para quem acabou de clonar o repositório.
  console.warn(
    '[basemap] VITE_CARTO_BASEMAP_KEY está vazia: os mapas vão desenhar o aviso ' +
      '"API KEY REQUIRED" do CARTO em vez do mapa. Copie o valor de .env.example ' +
      'para o seu .env.development.',
  );
}

/**
 * Host único e caminho `rastertiles/`, que é o endpoint que o CARTO documenta
 * hoje. A forma antiga (`{s}.basemaps.cartocdn.com/light_all/...`) continua
 * respondendo com a chave — conferido —, então isto é alinhamento com a
 * documentação, não correção de rota quebrada. O `{s}` sai porque existia para
 * furar o limite de conexões por host do HTTP/1.1, irrelevante sob HTTP/2.
 *
 * O `{r}` acompanha o `detectRetina` dos dois mapas: o `@2x` é servido neste
 * mesmo caminho (conferido, 65KB contra 24KB no mesmo tile).
 */
export const BASEMAP_TILE_URL = `https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}{r}.png?key=${CARTO_API_KEY}`;

/**
 * Obrigatória, não decorativa: o tier grátis do CARTO exige que CARTO e
 * OpenStreetMap sejam creditados em **todo** mapa. Os dois mapas passavam
 * `attributionControl={false}`, então o crédito nunca era desenhado — e o do
 * formulário nem recebia esta string. Não esconder com `display:none` nem com
 * `sr-only`: a condição é atribuição visível.
 */
export const BASEMAP_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';

/**
 * Política de referrer **por elemento**, que por isso vence a do documento.
 *
 * As chaves são validadas pelo `Referer`, e está confirmado que elas recusam
 * (403) um pedido que chegue sem ele. Uma política `same-origin` ou
 * `no-referrer` — vinda de um header da hospedagem, de um `helmet` ou de uma
 * `<meta name="referrer">` futura — suprimiria o header neste pedido
 * cross-origin e derrubaria o mapa **em produção**, com a tela vazia e nenhuma
 * pista ligando a causa ao mapa. Declarar aqui tira isso do campo do default do
 * navegador, que hoje nos favorece por sorte e não por decisão.
 *
 * `as const` em vez de anotar `ReferrerPolicy`: o @types/leaflet declara o seu
 * próprio `ReferrerPolicy`, que não inclui a string vazia do tipo do DOM, e a
 * anotação larga não casa com a prop.
 */
export const BASEMAP_REFERRER_POLICY = 'strict-origin-when-cross-origin' as const;
