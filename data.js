// Starter course: English -> Spanish. Format: [prompt, answer]. "/" separates accepted answers.
const COURSE = { lang: 'es-ES', name: 'Spanish', units: [
  { id: 'greet', title: 'Greetings', icon: '👋', cards: [
    ['hello','hola'],['goodbye','adiós'],['please','por favor'],['thank you','gracias'],
    ['good morning','buenos días'],['good night','buenas noches'],['yes','sí'],['sorry','lo siento / perdón']] },
  { id: 'people', title: 'People', icon: '🧑', cards: [
    ['the man','el hombre'],['the woman','la mujer'],['the boy','el niño'],['the girl','la niña'],
    ['the friend (male)','el amigo'],['the mother','la madre'],['the father','el padre'],['the family','la familia']] },
  { id: 'food', title: 'Food and drink', icon: '🍎', cards: [
    ['the water','el agua'],['the bread','el pan'],['the apple','la manzana'],['the milk','la leche'],
    ['the coffee','el café'],['the cheese','el queso'],['the egg','el huevo'],['the fish (as food)','el pescado']] },
  { id: 'places', title: 'Around town', icon: '🏙️', cards: [
    ['the house','la casa'],['the street','la calle'],['the station','la estación'],['the shop','la tienda'],
    ['the school','la escuela / el colegio'],['the beach','la playa'],['the city','la ciudad'],['the bathroom','el baño']] },
  { id: 'verbs', title: 'Everyday verbs', icon: '🏃', cards: [
    ['to eat','comer'],['to drink','beber / tomar'],['to speak','hablar'],['to live','vivir'],
    ['to want','querer'],['to go','ir'],['to have (possess)','tener'],['to do / to make','hacer']] },
  { id: 'phrases', title: 'Useful phrases', icon: '💬', cards: [
    ['How are you? (informal)','¿Cómo estás? / ¿Qué tal?'],['My name is Ana','Me llamo Ana'],
    ['Where is the station?','¿Dónde está la estación?'],['How much does it cost?','¿Cuánto cuesta?'],
    ['I do not understand','No entiendo / No comprendo'],['I would like a coffee','Quisiera un café / Me gustaría un café'],
    ['Do you speak English? (informal)','¿Hablas inglés?'],['See you tomorrow','Hasta mañana']] },
] };
