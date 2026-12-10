// Las 54 cartas de la Lotería Pokémon, con verso estilo lotería mexicana, tipo y color por tipo.

export const TYPE_COLORS = {
  Normal: '#A8A878',
  Fuego: '#F08030',
  Agua: '#6890F0',
  Planta: '#78C850',
  Eléctrico: '#F4C430',
  Hielo: '#73C6C6',
  Lucha: '#C03028',
  Veneno: '#A040A0',
  Tierra: '#D4A84A',
  Volador: '#A890F0',
  Psíquico: '#F85888',
  Bicho: '#A8B820',
  Roca: '#B8A038',
  Fantasma: '#705898',
  Dragón: '#7038F8',
  Siniestro: '#705848',
  Acero: '#9A9AB8',
  Hada: '#EE99AC',
  Objeto: '#CC2936',
};

// [nombre, tipo, emoji, verso]
const RAW = [
  ['Pikachu', 'Eléctrico', '⚡', 'Chispa en las mejillas, rayo en el corazón, ¡el compañero eléctrico de todo campeón!'],
  ['Charmander', 'Fuego', '🔥', 'Con la colita encendida camina sin temor, ¡la llama que no se apaga es su mejor valor!'],
  ['Squirtle', 'Agua', '🐢', 'Caparazón de tortuga y chorro a presión, ¡el que se moja primero pierde la lección!'],
  ['Bulbasaur', 'Planta', '🌱', 'Lleva un bulbo en la espalda que crece con el sol, ¡semillita de esperanza, verde como el frijol!'],
  ['Eevee', 'Normal', '🌟', 'Ocho caminos distintos lo esperan al crecer, ¡el que no sabe qué ser, todo lo puede ser!'],
  ['Jigglypuff', 'Hada', '🎤', 'Canta su canción de cuna y a todos hace dormir, ¡y si nadie le aplaude, los pinta sin pedir!'],
  ['Meowth', 'Normal', '🐱', 'Moneda en la frente y uñas para robar, ¡el gato que habla nunca deja de maullar!'],
  ['Psyduck', 'Agua', '🦆', 'Con dolor de cabeza siempre anda el pobre pato, ¡pero si se concentra te deja turulato!'],
  ['Snorlax', 'Normal', '😴', 'Come, duerme y ronca bloqueando el camino, ¡ni con flauta se despierta este gordo divino!'],
  ['Gengar', 'Fantasma', '👻', 'Sonrisa de travieso escondido en tu sombra, ¡el que de noche lo ve ni su nombre nombra!'],
  ['Mewtwo', 'Psíquico', '🧠', 'Nació en un laboratorio con poder sin igual, ¡con la mente te levanta, cuidado, es colosal!'],
  ['Mew', 'Psíquico', '🩷', 'Chiquito, rosa y juguetón, flota sin parar, ¡dicen que en sus genes todo está por empezar!'],
  ['Charizard', 'Fuego', '🐉', 'Alas de dragón y fuego en la garganta, ¡vuela por los cielos y a cualquiera espanta!'],
  ['Blastoise', 'Agua', '💦', 'Dos cañones en la concha, potencia de huracán, ¡apaga cualquier incendio con su chorro titán!'],
  ['Venusaur', 'Planta', '🌺', 'La flor sobre su lomo perfuma todo el lugar, ¡con rayo solar en mano nadie lo puede parar!'],
  ['Gyarados', 'Agua', '🌊', 'Era un pez que nadie quiso y hoy es furia del mar, ¡la paciencia hace dragones, no lo vayas a enojar!'],
  ['Magikarp', 'Agua', '🐟', 'Salpica y salpica sin hacer ningún daño, ¡pero espérate tantito, que crecerá en un año!'],
  ['Onix', 'Roca', '🪨', 'Serpiente de piedra que cava sin cesar, ¡túneles bajo la tierra él solito va a excavar!'],
  ['Geodude', 'Roca', '✊', 'Piedra con dos brazos que rueda por el cerro, ¡si te topas con él, ponte casco de fierro!'],
  ['Machop', 'Lucha', '💪', 'Entrena todo el día, levanta lo que sea, ¡el chiquito musculoso nunca pierde la pelea!'],
  ['Hitmonlee', 'Lucha', '🦵', 'Patadas como resortes que estiran sin final, ¡el pateador de goma no tiene rival!'],
  ['Abra', 'Psíquico', '🥄', 'Duerme dieciocho horas y si lo ves, se va, ¡teletransporte al vuelo, ya no está, ya no está!'],
  ['Alakazam', 'Psíquico', '🔮', 'Cucharas en las manos y un cerebro genial, ¡tanta sabiduría no le cabe en el morral!'],
  ['Haunter', 'Fantasma', '🖐️', 'Manos que flotan solas y una lengua de miedo, ¡te hace cosquillas frías y luego se ríe quedo!'],
  ['Dragonite', 'Dragón', '🐲', 'Grandote y bonachón, vuela por todo el mar, ¡el dragón cartero que no deja de entregar!'],
  ['Lapras', 'Agua', '🛳️', 'Lleva gente en su lomo cruzando el ancho mar, ¡con su canto melodioso te va a hacer suspirar!'],
  ['Vulpix', 'Fuego', '🦊', 'Seis colitas de fuego y pelaje rojizo, ¡la zorrita encantadora que a todos tiene hechizo!'],
  ['Ninetales', 'Fuego', '🏮', 'Nueve colas doradas y mil años de vida, ¡quien le jale una cola tendrá maldición cumplida!'],
  ['Growlithe', 'Fuego', '🐕', 'Perrito valiente que protege su hogar, ¡ladra con llamaradas al que se quiera acercar!'],
  ['Arcanine', 'Fuego', '🦁', 'Corre como el viento, legendario y veloz, ¡su rugido de fuego se oye a una sola voz!'],
  ['Ponyta', 'Fuego', '🐴', 'Crines de fuego al trote por todo el corral, ¡el potrillo más ardiente de todo el chaparral!'],
  ['Oddish', 'Planta', '🌿', 'Camina de noche plantado en el jardín, ¡una hierbita andante que baila hasta el fin!'],
  ['Bellsprout', 'Planta', '🌾', 'Flaco como una rama y boca de campana, ¡se mueve como látigo toda la mañana!'],
  ['Caterpie', 'Bicho', '🐛', 'Gusanito verde que come sin parar, ¡un día será mariposa y alto va a volar!'],
  ['Butterfree', 'Bicho', '🦋', 'Alas de mariposa y polvo de dormir, ¡revolotea en el viento, no la dejes ir!'],
  ['Beedrill', 'Bicho', '🐝', 'Tres aguijones listos y zumbido feroz, ¡si molestas su panal, corre más que veloz!'],
  ['Pidgey', 'Volador', '🐦', 'Pajarito sencillo que alborota el viento, ¡el primero que atrapas, y lo atrapas contento!'],
  ['Zubat', 'Veneno', '🦇', 'En cuevas oscuras sale a revolotear, ¡ay, otra vez un Zubat, ya no lo quiero encontrar!'],
  ['Ekans', 'Veneno', '🐍', 'Se enrosca en el pasto y sisea al pasar, ¡la serpiente al revés que te quiere asustar!'],
  ['Koffing', 'Veneno', '💨', 'Globo de gas que flota con cara de malvado, ¡tápate la nariz, que ya llegó el apestado!'],
  ['Grimer', 'Veneno', '🟣', 'Lodo morado que escurre por el drenaje, ¡no lo pises descalzo, cuidado con su oleaje!'],
  ['Sandshrew', 'Tierra', '🦔', 'Se hace bolita en la arena del desierto, ¡con sus garras escarba hasta encontrar el huerto!'],
  ['Diglett', 'Tierra', '🕳️', 'Asoma la cabeza y se vuelve a esconder, ¡nadie sabe qué hay abajo ni lo llegará a saber!'],
  ['Cubone', 'Tierra', '🦴', 'Lleva un casco de hueso y un garrote en la mano, ¡el pequeño solitario de corazón soberano!'],
  ['Jynx', 'Hielo', '💋', 'Baila con mucha gracia y besa con frío glacial, ¡su canto congela, su ritmo es sin igual!'],
  ['Articuno', 'Hielo', '❄️', 'Ave de hielo que trae la nevada, ¡su vuelo deja escarcha en toda la cañada!'],
  ['Zapdos', 'Eléctrico', '🌩️', 'Ave de tormenta que truena en el cielo, ¡cuando abre sus alas cae un rayo hasta el suelo!'],
  ['Moltres', 'Fuego', '☄️', 'Ave de llamas que anuncia la primavera, ¡con cada aleteo prende una hoguera!'],
  ['Togepi', 'Hada', '🥚', 'Bebé dentro de un huevo lleno de felicidad, ¡reparte buena suerte por toda la ciudad!'],
  ['Clefairy', 'Hada', '🌙', 'Baila bajo la luna con su dedito arriba, ¡las estrellas la saludan, la hada más festiva!'],
  ['Umbreon', 'Siniestro', '🌑', 'Anillos que brillan en la noche cerrada, ¡el guardián de la luna no le teme a nada!'],
  ['Steelix', 'Acero', '⛓️', 'Serpiente de acero más dura que el diamante, ¡excava la montaña con fuerza de gigante!'],
  ['Lucario', 'Lucha', '🐺', 'Siente el aura de todos con los ojos cerrados, ¡el guerrero leal de puños bien templados!'],
  ['Pokébola', 'Objeto', '🔴', 'Roja por arriba, blanca por abajo, ¡lánzala con fuerza y atrapa sin trabajo!'],
];

const slugify = (text) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export const CARDS = RAW.map(([nombre, tipo, emoji, verso], i) => {
  const id = i + 1;
  const slug = `${String(id).padStart(2, '0')}-${slugify(nombre)}`;
  return { id, nombre, verso, tipo, slug, emoji, color: TYPE_COLORS[tipo], imagen_url: `/cards/${slug}.svg` };
});

export const TOTAL_CARDS = CARDS.length; // 54

export const cardById = (id) => CARDS[id - 1] ?? null;
export const cardBySlug = (slug) => CARDS.find((c) => c.slug === slug) ?? null;
export const cardName = (id) => cardById(id)?.nombre ?? `Carta ${id}`;

/** Versión ligera para las casillas de los tableros (sin verso). */
export const cellInfo = (id) => {
  const { nombre, tipo, emoji, color, imagen_url } = cardById(id);
  return { id, nombre, tipo, emoji, color, imagen_url };
};
