const listaPokemon = document.querySelector("#listaPokemon");
const botonesHeader = document.querySelectorAll(".btn-header");
const inputBusqueda = document.querySelector("#busqueda");
const btnMostrarFavoritos = document.querySelector("#mostrar-favoritos");
const btnOcultarFavoritos = document.querySelector("#ocultar-favoritos");
let URL = "https://pokeapi.co/api/v2/pokemon/";
let todosLosPokemon = [];
let modoFavoritos = false;
let tipoActivo = "ver-todos";
let cargando = true;


// Se cargan una sola vez; los filtros trabajan sobre este arreglo ya ordenado por número
async function cargarPokemon() {
    actualizarVista();

    const peticiones = [];
    for (let i = 1; i <= 151; i++) {
        peticiones.push(fetch(URL + i).then((response) => response.json()));
    }

    // allSettled: si falla un Pokémon, los demás se muestran igual
    const resultados = await Promise.allSettled(peticiones);
    todosLosPokemon = resultados
        .filter(resultado => resultado.status === "fulfilled")
        .map(resultado => resultado.value)
        .sort((a, b) => a.id - b.id);

    cargando = false;
    actualizarVista();
}


function obtenerFavoritos() {
    const favoritos = localStorage.getItem('pokemonFavoritos');
    return favoritos ? JSON.parse(favoritos) : [];
}


function guardarFavoritos(favoritos) {
    localStorage.setItem('pokemonFavoritos', JSON.stringify(favoritos));
}


function esFavorito(pokemonId) {
    const favoritos = obtenerFavoritos();
    return favoritos.some(p => p.id === pokemonId);
}


function toggleFavorito(poke) {
    const favoritos = obtenerFavoritos();
    const existe = favoritos.findIndex(p => p.id === poke.id);
    
    if (existe !== -1) {

        favoritos.splice(existe, 1);
    } else {

        favoritos.push({
            id: poke.id,
            name: poke.name,
            sprites: poke.sprites,
            types: poke.types,
            height: poke.height,
            weight: poke.weight
        });
    }
    
    guardarFavoritos(favoritos);
    actualizarVista();
}

// La PokéAPI entrega la altura en decímetros y el peso en hectogramos
function mostrarPokemon(poke, mostrarBotonFavorito = true) {

    let tipos = poke.types.map((type) => `<p class="${type.type.name} tipo">${type.type.name}</p>`);
    tipos = tipos.join('');

    let pokeId = poke.id.toString();
    if (pokeId.length === 1) {
        pokeId = "00" + pokeId;
    } else if (pokeId.length === 2) {
        pokeId = "0" + pokeId;
    }

    const esFav = esFavorito(poke.id);
    const botonFavorito = mostrarBotonFavorito ? `
        <button class="btn-favorito ${esFav ? 'activo' : ''}" data-pokemon-id="${poke.id}">
            ${esFav ? '★' : '☆'}
        </button>
    ` : '';

    const div = document.createElement("div");
    div.classList.add("pokemon");
    div.innerHTML = `
        <p class="pokemon-id-back">#${pokeId}</p>
        <div class="pokemon-imagen">
            <img src="${poke.sprites.other["official-artwork"].front_default}" alt="${poke.name}">
        </div>
        <div class="pokemon-info">
            <div class="nombre-contenedor">
                <p class="pokemon-id">#${pokeId}</p>
                <h2 class="pokemon-nombre">${poke.name}</h2>
            </div>
            <div class="pokemon-tipos">
                ${tipos}
            </div>
            <div class="pokemon-stats">
                <p class="stat">${poke.height / 10} m</p>
                <p class="stat">${poke.weight / 10} kg</p>
            </div>
            ${botonFavorito}
        </div>
    `;
    

    if (mostrarBotonFavorito) {
        const btnFav = div.querySelector('.btn-favorito');
        btnFav.addEventListener('click', () => {
            const pokemonCompleto = todosLosPokemon.find(p => p.id === poke.id) || poke;
            toggleFavorito(pokemonCompleto);
        });
    }
    
    listaPokemon.append(div);
}


function mostrarMensaje(texto) {
    listaPokemon.innerHTML = `<p class="sin-resultados">${texto}</p>`;
}


function actualizarVista() {
    const nombre = inputBusqueda.value.toLowerCase().trim();
    let lista;

    if (modoFavoritos) {
        lista = obtenerFavoritos();
        if (lista.length === 0) {
            mostrarMensaje("No tienes pokemon favoritos aún.");
            return;
        }
    } else {
        if (cargando) {
            mostrarMensaje("Cargando pokemon...");
            return;
        }
        if (todosLosPokemon.length === 0) {
            mostrarMensaje("No se pudieron cargar los pokemon. Recarga la página.");
            return;
        }
        lista = todosLosPokemon.filter(poke =>
            tipoActivo === "ver-todos" || poke.types.some(type => type.type.name === tipoActivo)
        );
    }

    lista = lista.filter(poke => poke.name.toLowerCase().includes(nombre));

    if (lista.length === 0) {
        const tipo = !modoFavoritos && tipoActivo !== "ver-todos" ? ` en el tipo ${tipoActivo}` : "";
        mostrarMensaje(`No se encontraron pokemon${tipo}.`);
        return;
    }

    listaPokemon.innerHTML = "";
    lista.forEach(poke => mostrarPokemon(poke));
}


function cambiarModo(favoritos, tipo = "ver-todos") {
    modoFavoritos = favoritos;
    tipoActivo = tipo;
    btnMostrarFavoritos.style.display = favoritos ? 'none' : 'block';
    btnOcultarFavoritos.style.display = favoritos ? 'block' : 'none';
    inputBusqueda.value = '';
    actualizarVista();
}


inputBusqueda.addEventListener('input', actualizarVista);
btnMostrarFavoritos.addEventListener('click', () => cambiarModo(true));
btnOcultarFavoritos.addEventListener('click', () => cambiarModo(false));
botonesHeader.forEach(boton => boton.addEventListener('click', () => cambiarModo(false, boton.id)));

cargarPokemon();
