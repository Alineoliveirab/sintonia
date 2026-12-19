// Identificação do projeto Firebase. Não é segredo: todo site que usa Firebase
// expõe isto. Quem protege os dados são as regras em database.rules.json.
export const firebaseConfig = {
  apiKey: 'AIzaSyApa5Mfd7zm5nX1nU_ubfibhFmOIk8it2Q',
  authDomain: 'sintonia-jogo-32658.firebaseapp.com',
  databaseURL: 'https://sintonia-jogo-32658-default-rtdb.firebaseio.com',
  projectId: 'sintonia-jogo-32658',
  appId: '1:723556096752:web:b154f17c8a7d90efec0035',
}

export const onlineAvailable = Boolean(firebaseConfig) || import.meta.env.DEV
