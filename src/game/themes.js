// Temas e cartas embutidos. Cada carta é um espectro: [esquerda, direita].
// Cartas e temas criados pelo usuário ficam em localStorage (src/storage).
// `adult: true` → tema começa desmarcado na tela inicial.

const raw = {
  personalidade: {
    name: 'Personalidade',
    icon: 'Smile',
    cards: [
      ['Humilde', 'Se acha'],
      ['Tímido', 'Faz amizade na fila do banco'],
      ['Maduro', 'Criança de 30 anos'],
      ['Calmo', 'Barraqueiro'],
      ['Autêntico', 'Falso'],
      ['Inocente', 'Malicioso'],
      ['Carismático', 'Insuportável'],
      ['Dramática', 'Plena'],
      ['Organizado', 'Caótico'],
      ['Sincero', 'Sem filtro nenhum'],
      ['Pessoa de bom dia', 'Não fala antes do café'],
      ['Corajoso', 'Covarde'],
    ],
  },
  genero: {
    name: 'Gênero & Estereótipos',
    icon: 'PersonStanding',
    cards: [
      ['Coisa de homem', 'Coisa de mulher'],
      ['Coisa de menina', 'Coisa de mulher'],
      ['Coisa de homem de 30 anos', 'Coisa de menino de 30 anos'],
      ['Coisa de pick me girl', "Coisa de girl's girl"],
      ['Machista', 'Desconstruído'],
      ['Coisa de esquerdomacho', 'Coisa de redpill'],
      ['Coisa de hétero top', 'Coisa de homem que faz terapia'],
      ['Coisa de macho escroto', 'Coisa de cara fofo'],
      ['Menina que só tem amigo homem', 'Menina que só tem amiga mulher'],
      ['Mulher que "não liga pra drama"', 'Mulher que é o próprio drama'],
      ['Homem de academia', 'Homem gamer'],
      ['Menina de academia', 'Menina de signo'],
      ['Coisa de mulher bêbada', 'Coisa de homem bêbado'],
      ['Patricinha', 'Maloqueira'],
      ['Nerd', 'Popular'],
      ['Feminismo de verdade', 'Feminismo de story'],
    ],
  },
  polemicas: {
    name: 'Relacionamentos',
    icon: 'Heart',
    cards: [
      ['Green flag', 'Red flag'],
      ['Romântico', 'Grudento'],
      ['Apaixonado', 'Emocionado'],
      ['Paixão', 'Obsessão'],
      ['Partidão', 'Furada'],
      ['Amor de verdade', 'Carência'],
      ['Mistério', 'Desinteresse'],
      ['Conta como traição', 'Não conta como traição'],
      ['Micro-traição', 'Paranoia sua'],
      ['Ficante', 'Já é namoro e ninguém avisou'],
      ['Situationship saudável', 'Situationship que destrói a saúde mental'],
      ['Direito no relacionamento', 'Crime no relacionamento'],
      ['Amizade com ex: maturidade', 'Amizade com ex: problema anunciado'],
      ['Ex que eu voltaria', 'Ex que é caso de polícia'],
      ['Ciúme fofo', 'Ciúme de B.O.'],
      ['Pedido de namoro romântico', 'Pedido de namoro constrangedor'],
      ['Encontro dos sonhos', 'Encontro que vira história pros amigos'],
      ['Diferença de idade aceitável', 'Diferença de idade que dá ruim'],
      ['Prova de amor', 'Pedido absurdo'],
      ['Mentira pra não magoar', 'Mentira que acaba tudo'],
      ['Não abala um casamento', 'Acaba com um casamento'],
      ['Ok no 1º encontro', 'Jamais no 1º encontro'],
      ['Sinal de carinho', 'Sinal de controle'],
      ['Ok olhar o celular do outro', 'Invasão total'],
      ['Dividir a conta', 'Quem chamou paga'],
      ['Esquecer data especial: ok', 'Esquecer data especial: crime'],
    ],
  },
  amizades: {
    name: 'Amizades',
    icon: 'Users',
    cards: [
      ['Amigo de verdade', 'Amigo de conveniência'],
      ['Amigo de festa', 'Amigo de verdade'],
      ['Erro aceitável', 'Fim da amizade'],
      ['Conselho sincero', 'Inveja disfarçada'],
      ['Amigo que segura seu cabelo', 'Amigo que filma tudo'],
      ['Amiga que dá conselho', 'Amiga que dá coragem pra fazer besteira'],
      ['Amigo pra ir num velório', 'Amigo pra ir numa balada'],
      ['Grupo do zap oficial', 'Grupo paralelo sem uma pessoa'],
      ['Amizade saudável', 'Amizade tóxica'],
      ['Contaria pra amiga', 'Levaria pro túmulo'],
      ['Fofoca leve', 'Fofoca perigosa'],
      ['Ok emprestar dinheiro', 'Nunca emprestar dinheiro'],
    ],
  },
  familia: {
    name: 'Família',
    icon: 'House',
    cards: [
      ['Assunto pro almoço de domingo', 'Assunto que acaba com o almoço'],
      ['Pode contar pra mãe', 'Mãe nunca pode saber'],
      ['Mãe aprova o namorado', 'Mãe fecha a porta na cara'],
      ['Tradição de família', 'Trauma de família'],
      ['Sogra parceira', 'Sogra vilã de novela'],
      ['Pai presente', 'Pai de fim de semana'],
      ['Briga de irmão normal', 'Briga de irmão que vai pro tribunal'],
      ['Segredo de família que pode vazar', 'Segredo que destrói a família'],
      ['Nome de vó', 'Nome de neta'],
      ['Presente de vó', 'Presente de amigo secreto da firma'],
    ],
  },
  trabalho: {
    name: 'Trabalho',
    icon: 'Briefcase',
    cards: [
      ['Motivo pra pedir demissão', 'Aguenta firme'],
      ['Atestado legítimo', 'Atestado de ressaca'],
      ['Chefe parceiro', 'Chefe tóxico'],
      ['Proatividade', 'Puxa-saco'],
      ['Coisa que se fala na entrevista', 'Coisa que te elimina na hora'],
      ['Salário digno', 'Esmola'],
      ['Reunião necessária', 'Reunião que podia ser um e-mail'],
      ['Colega fofoqueiro', 'Colega que finge que não sabe de nada'],
      ['Colega dos sonhos', 'Colega que esquenta peixe no micro-ondas'],
      ['Desculpa pra faltar genial', 'Desculpa que ninguém acredita'],
      ['Trabalhar com o que ama', 'Trabalhar pelo dinheiro'],
    ],
  },
  internet: {
    name: 'Internet & Gerações',
    icon: 'Smartphone',
    cards: [
      ['Coisa de Geração Z', 'Coisa de Millennial'],
      ['Coisa de jovem', 'Coisa de velho'],
      ['Tiozão do Facebook', 'Criança do TikTok'],
      ['Cringe', 'Ícone'],
      ['Emoji de velho', 'Emoji de jovem'],
      ['Story que devia ser apagado', 'Story que merece prêmio'],
      ['Print que vale ouro', 'Print que destrói vidas'],
      ['Influencer útil', 'Influencer inútil'],
      ['Cancelamento justo', 'Cancelamento exagerado'],
      ['Visualizar e não responder', 'Responder em 1 segundo'],
      ['Bloqueio merecido', 'Bloqueio dramático'],
      ['Tendência de TikTok', 'Clássico da internet'],
    ],
  },
  dinheiro: {
    name: 'Dinheiro & Brasilidades',
    icon: 'Wallet',
    cards: [
      ['Coisa de rico', 'Coisa de pobre'],
      ['Chique', 'Brega'],
      ['Discreto', 'Exibido'],
      ['Raiz', 'Nutella'],
      ['Vale cada centavo', 'Roubo à mão armada'],
      ['Investimento', 'Gasto burro'],
      ['Mão de vaca', 'Consumista'],
      ['Faria por R$ 100', 'Não faria nem por R$ 1 milhão'],
      ['Patrimônio nacional', 'Vergonha nacional'],
      ['Coisa de interior', 'Coisa de capital'],
      ['Comida de verdade', 'Lanche'],
      ['Melhor feriado', 'Pior feriado'],
      ['Carnaval', 'São João'],
      ['Gambiarra genial', 'Gambiarra perigosa'],
      ['Compra por impulso', 'Compra planejada'],
    ],
  },
  moral: {
    name: 'Moral & Julgamentos',
    icon: 'Scale',
    cards: [
      ['Aceitável', 'Inaceitável'],
      ['Normal', 'Estranho'],
      ['Perdoável', 'Imperdoável'],
      ['Inofensivo', 'Perigoso'],
      ['Exagero', 'Pouco caso'],
      ['Pecado', 'Terça-feira normal'],
      ['Crime', 'Esperteza'],
      ['Golpe', 'Estratégia'],
      ['Opinião', 'Ofensa'],
      ['Mentira aceitável', 'Mentira imperdoável'],
      ['Faria se ninguém descobrisse', 'Não faria nem sozinho'],
      ['Vingança justa', 'Vingança psicopata'],
      ['Deveria ser proibido', 'Deveria ser liberado'],
      ['Machismo que eu concordo', 'Crime'],
      ['Coisa de esquerda', 'Coisa de direita'],
      ['Atitude nobre', 'Atitude questionável'],
      ['Ser sincero', 'Ser grosso'],
    ],
  },
  telas: {
    name: 'Séries, Filmes & Novelas',
    icon: 'Clapperboard',
    cards: [
      ['Filme pra chorar', 'Filme pra dormir'],
      ['Obra-prima', 'Bomba'],
      ['Plot twist genial', 'Todo mundo já sabia'],
      ['Final perfeito', 'Final que me deu raiva'],
      ['Spoiler aceitável', 'Spoiler imperdoável'],
      ['Série de conforto', 'Série que dá ansiedade'],
      ['Remake necessário', 'Remake criminoso'],
      ['Casal que eu shippo', 'Casal forçado'],
      ['Personagem que eu pegaria', 'Personagem que eu bloquearia'],
      ['Vilão que eu defenderia', 'Vilão que merecia pior'],
      ['Morte que me fez chorar', 'Morte que eu comemorei'],
      ['Mocinha chata', 'Vilã ícone'],
      ['Desenho de criança', 'Desenho que traumatizou geral'],
      ['Superestimado', 'Subestimado'],
      ['Filme pra chorar', 'Filme pra rir'],
      ['Personagem irritante', 'Personagem adorável'],
      ['Sequência pior', 'Sequência melhor'],
      ['Assusta pouco', 'Não durmo depois'],
      ['Maratonável', 'Um episódio por semana'],
      ['Pipoca', 'Cult'],
    ],
  },
  pop: {
    name: 'Música, Famosos & Realities',
    icon: 'Mic2',
    cards: [
      ['Hino', 'Música chiclete insuportável'],
      ['Música de chuveiro', 'Música de karaokê bêbado'],
      ['Música pra chorar', 'Música pra chorar dançando'],
      ['Música de casamento', 'Música de término'],
      ['Trilha sonora da minha vida', 'Música que eu pulo'],
      ['Brega', 'Hit'],
      ['Envelheceu bem', 'Envelheceu mal'],
      ['Famoso que eu queria de amigo', 'Famoso de quem eu fugiria'],
      ['Celebridade gente boa', 'Celebridade antipática'],
      ['Ganharia o BBB', 'Sai na primeira semana'],
      ['Barraco de reality', 'Barraco da vida real'],
      ['Meme eterno', 'Meme que morreu'],
      ['Fofoca de famoso que importa', 'Fofoca que ninguém pediu'],
      ['Underground', 'Mainstream'],
      ['Era subestimada', 'Era icônica'],
      ['Clipe sem graça', 'Clipe lendário'],
      ['Fandom tranquilo', 'Fandom intenso'],
      ['Feat que não deu certo', 'Feat perfeito'],
      ['Look discreto', 'Look de premiação polêmico'],
      ['Show intimista', 'Show de estádio'],
      ['Voz suave', 'Voz potente'],
    ],
  },
  diadia: {
    name: 'Dia a Dia & Opiniões',
    icon: 'Coffee',
    cards: [
      ['Vale a pena', 'Perda de tempo'],
      ['Clássico', 'Descartável'],
      ['Talento', 'Sorte'],
      ['Arte', 'Lixo'],
      ['Genial', 'Burro'],
      ['Saudável', 'Porcaria'],
      ['Nojento', 'Delicioso'],
      ['Relaxante', 'Estressante'],
      ['Tédio', 'Adrenalina'],
      ['Engraçado', 'Ofensivo'],
      ['Vergonha alheia', 'Orgulho alheio'],
      ['Nostálgico', 'Esquecível'],
      ['Bom presente de aniversário', 'Péssimo presente de aniversário'],
      ['Barato', 'Caro'],
      ['Necessidade', 'Luxo'],
      ['Café da manhã', 'Jantar'],
      ['Tarefa rápida', 'Tarefa interminável'],
      ['Doce', 'Salgado'],
      ['Programa de sábado', 'Programa de segunda'],
      ['Quente', 'Frio'],
    ],
  },
  aleatorio: {
    name: 'Caos & Absurdos',
    icon: 'Shuffle',
    cards: [
      ['Lógico', 'Sem sentido'],
      ['Possível', 'Impossível'],
      ['Real', 'Fake'],
      ['Mito', 'Verdade'],
      ['Sobrevive no apocalipse zumbi', 'Morre no primeiro dia'],
      ['Cheiro bom', 'Cheiro de defunto'],
      ['Assustador às 3h da manhã', 'Tranquilo às 3h da manhã'],
      ['Assombração', 'Vizinho barulhento'],
      ['Nome de pet', 'Nome de gente'],
      ['Nome bonito pra filho', 'Nome que é crime'],
      ['Combinação de comida genial', 'Combinação de comida criminosa'],
      ['Superpoder inútil', 'Superpoder que acaba com o mundo'],
      ['Coisa que seu cachorro pensa', 'Coisa que seu gato pensa'],
      ['Levaria pra uma ilha deserta', 'Jogaria no mar'],
      ['Morte épica', 'Morte ridícula'],
      ['Desculpa esfarrapada', 'Desculpa convincente'],
      ['Ideia genial', 'Ideia péssima'],
      ['Cara de vilão', 'Cara de herói'],
      ['Profissão tranquila', 'Profissão caótica'],
      ['Nome de banda', 'Nome de remédio'],
    ],
  },
  adulto: {
    name: 'Adulto (+18)',
    icon: 'Flame',
    adult: true,
    cards: [
      ['Sexy', 'Broxante'],
      ['Safado', 'Santinho'],
      ['Romântico', 'Selvagem'],
      ['Tabu', 'Normal'],
      ['Fetiche', 'Bizarrice'],
      ['Excitante', 'Constrangedor'],
      ['Experiente', 'Inexperiente'],
      ['Experiência', 'Trauma'],
      ['Coisa que acende o clima', 'Coisa que mata o clima'],
      ['Desempenho de atleta', 'Desempenho de estagiário'],
      ['Preliminar', 'Já é o evento principal'],
      ['Lugar ousado', 'Lugar proibido'],
      ['Fantasia realizável', 'Só na imaginação'],
      ['Faria de novo', 'Nunca mais'],
      ['Apelido fofo na hora H', 'Apelido que corta o clima'],
      ['Bêbado feliz', 'Bêbado chorão'],
      ['Ficaria com essa pessoa', 'Nem com 10 doses'],
      ['Hora de ir embora', 'A noite só começou'],
      ['Vexame esquecível', 'Vexame eterno'],
      ['Cantada que funciona', 'Cantada que dá vergonha'],
      ['Dança sensual', 'Dança de tio no casamento'],
      ['Ressaca leve', 'Morte em vida'],
    ],
  },
}

// As seções acima são agrupadas em poucos temas para a tela inicial.
const GROUPS = [
  { id: 'polemicas', name: 'Relacionamentos', icon: 'Heart', from: ['polemicas'] },
  { id: 'moral', name: 'Polêmicas', icon: 'Scale', from: ['moral', 'genero'] },
  { id: 'convivencia', name: 'Gente & Convivência', icon: 'Users', from: ['personalidade', 'amizades', 'familia', 'trabalho'] },
  { id: 'telas', name: 'Cultura Pop', icon: 'Clapperboard', from: ['telas', 'pop', 'internet'] },
  { id: 'diadia', name: 'Dia a Dia & Brasilidades', icon: 'Coffee', from: ['diadia', 'dinheiro'] },
  { id: 'aleatorio', name: 'Caos & Absurdos', icon: 'Shuffle', from: ['aleatorio'] },
  { id: 'adulto', name: 'Adulto (+18)', icon: 'Flame', adult: true, from: ['adulto'] },
]

// Seção antiga → tema atual (cartas extras salvas em ids antigos continuam aparecendo).
const ALIAS = Object.fromEntries(GROUPS.flatMap((g) => g.from.map((s) => [s, g.id])))

export const BUILTIN_THEMES = GROUPS.map((g) => {
  const seen = new Set()
  const cards = g.from.flatMap((sid) =>
    raw[sid].cards.map(([left, right], i) => ({ id: `${sid}-${i}`, left, right, themeId: g.id })),
  )
  return {
    id: g.id,
    name: g.name,
    icon: g.icon,
    adult: !!g.adult,
    builtin: true,
    cards: cards.filter((c) => {
      const k = `${c.left}|${c.right}`.toLowerCase()
      if (seen.has(k)) return false
      seen.add(k)
      return true
    }),
  }
})

// Junta temas embutidos + personalizados + cartas extras salvas pelo usuário.
// Identifica uma carta original pelo texto: continua valendo se a lista mudar de ordem.
export const cardKey = (c) => `${c.left}|${c.right}`.toLowerCase()

export function mergeThemes(custom) {
  const removed = new Set(custom?.removed ?? [])
  const extra = {}
  for (const [sid, cards] of Object.entries(custom?.extraCards ?? {})) {
    const gid = ALIAS[sid] ?? sid
    extra[gid] = [...(extra[gid] ?? []), ...cards]
  }
  const builtins = BUILTIN_THEMES.map((t) => ({
    ...t,
    removed: t.cards.filter((c) => removed.has(cardKey(c))),
    cards: [...t.cards.filter((c) => !removed.has(cardKey(c))), ...(extra[t.id] ?? []).map((c) => ({ ...c, themeId: t.id, custom: true }))],
  }))
  const mine = (custom?.themes ?? []).map((t) => ({
    ...t,
    icon: 'Sparkles',
    builtin: false,
    cards: t.cards.map((c) => ({ ...c, themeId: t.id, custom: true })),
  }))
  return [...builtins, ...mine]
}

export function buildDeck(themes, selectedIds) {
  return themes
    .filter((t) => selectedIds.includes(t.id))
    .flatMap((t) => t.cards.map(({ left, right, themeId, id }) => ({ id, left, right, themeId })))
}
