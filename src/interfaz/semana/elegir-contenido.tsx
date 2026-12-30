import { Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { alimentoDe, type ServicioAlimentos } from '../../aplicacion/servicio-alimentos';
import { filtrarPorNombre } from '../../dominio/alimentos/fuente-alimentos';
import type { Contenido } from '../../dominio/menu/seleccion';
import { CATEGORIAS_PLATO, type CategoriaPlato } from '../../dominio/platos/plato';
import { usarBusqueda } from '../alimentos/usar-alimentos';
import { mensajeDeError } from '../comun/mensaje-de-error';
import { escribirKcal } from '../comun/numeros';
import { Selector } from '../comun/selector';
import { TEXTOS } from '../comun/textos';
import { leerReceta, lineaNueva, type LineaReceta } from '../platos/borrador-receta';
import { LineasReceta } from '../platos/ingredientes-receta';
import type { PlatoCalculado } from '../platos/usar-platos';

const MAXIMO_INGREDIENTES = 8;

interface Propiedades {
  readonly titulo: string;
  /** Lleva al buscador al aparecer, por si queda fuera de la vista. */
  readonly enfocar: boolean;
  readonly platos: readonly PlatoCalculado[];
  readonly servicioAlimentos: ServicioAlimentos;
  readonly alElegir: (contenido: Contenido, cantidad?: number) => void;
}

/** Busca a la vez en los platos y en los ingredientes. */
export function ElegirContenido(propiedades: Propiedades) {
  const { titulo, enfocar, platos, servicioAlimentos, alElegir } = propiedades;
  const buscador = useRef<HTMLInputElement>(null);
  const [texto, setTexto] = useState('');
  const [categoria, setCategoria] = useState<CategoriaPlato | ''>('');
  const [linea, setLinea] = useState<LineaReceta>();
  const { encontrados, error } = usarBusqueda(servicioAlimentos, texto, undefined);
  const { semana } = TEXTOS;

  useEffect(() => {
    if (enfocar) buscador.current?.focus();
  }, [enfocar]);

  const elegir = (contenido: Contenido, cantidad?: number) => {
    setTexto('');
    setLinea(undefined);
    alElegir(contenido, cantidad);
  };
  if (linea) {
    return (
      <CantidadIngrediente
        linea={linea}
        servicio={servicioAlimentos}
        alCambiar={setLinea}
        alAnadir={elegir}
      />
    );
  }

  const deLaCategoria = platos
    .filter(({ plato }) => categoria === '' || plato.descripcion.categoria === categoria)
    .map((uno) => ({ ...uno, nombre: uno.plato.nombre }));
  const visibles = texto.trim() === '' ? deLaCategoria : filtrarPorNombre(deLaCategoria, texto);
  return (
    <section className="elegir" aria-label={titulo}>
      <h3>{titulo}</h3>
      <label className="buscador">
        <Search aria-hidden />
        <input
          ref={buscador}
          type="search"
          value={texto}
          placeholder={semana.buscar}
          aria-label={semana.buscar}
          onChange={(evento) => {
            setTexto(evento.target.value);
          }}
        />
      </label>
      {error !== undefined && <p role="alert">{mensajeDeError(error)}</p>}
      <Selector
        etiqueta={TEXTOS.platos.filtroCategoria}
        valor={categoria}
        opciones={CATEGORIAS_PLATO}
        textos={TEXTOS.categorias}
        vacio={TEXTOS.platos.todas}
        alCambiar={setCategoria}
      />
      {visibles.length > 0 ? (
        <ul className="lista" aria-label={TEXTOS.platos.titulo}>
          {visibles.map(({ plato, racion }) => (
            <Opcion
              key={plato.id}
              nombre={plato.nombre}
              kcal={racion?.valores.kcal ?? null}
              por={TEXTOS.platos.porRacion}
              alElegir={() => {
                elegir({ tipo: 'PLATO', platoId: plato.id });
              }}
            />
          ))}
        </ul>
      ) : (
        <p className="tenue">{platos.length === 0 ? semana.sinPlatos : semana.ningunPlato}</p>
      )}
      {encontrados && (
        <>
          <h3>{semana.ingredientes}</h3>
          {encontrados.length === 0 && <p className="tenue">{semana.ningunIngrediente}</p>}
          <ul className="lista" aria-label={semana.ingredientes}>
            {encontrados.slice(0, MAXIMO_INGREDIENTES).map((encontrado) => {
              const alimento = alimentoDe(encontrado);
              return (
                <Opcion
                  key={alimento.id}
                  nombre={
                    alimento.marca ? `${alimento.nombre} · ${alimento.marca}` : alimento.nombre
                  }
                  kcal={alimento.fichas.actual.valoresPor100.kcal}
                  por={TEXTOS.alimentos.por100[alimento.unidad]}
                  alElegir={() => {
                    setLinea(lineaNueva(alimento));
                  }}
                />
              );
            })}
          </ul>
          {encontrados.length > MAXIMO_INGREDIENTES && (
            <p className="tenue">
              {TEXTOS.alimentos.hayMas(encontrados.length - MAXIMO_INGREDIENTES)}
            </p>
          )}
        </>
      )}
      {!encontrados && <p className="tenue">{semana.ayudaIngredientes}</p>}
    </section>
  );
}

interface PropiedadesOpcion {
  readonly nombre: string;
  readonly kcal: number | null;
  readonly por: string;
  readonly alElegir: () => void;
}

function Opcion({ nombre, kcal, por, alElegir }: PropiedadesOpcion) {
  return (
    <li>
      <button type="button" className="fila" onClick={alElegir}>
        <span className="fila-texto">
          <span className="fila-nombre">{nombre}</span>
          <span className="tenue">
            {escribirKcal(kcal)} {por}
          </span>
        </span>
        <Plus aria-hidden />
      </button>
    </li>
  );
}

interface PropiedadesCantidad {
  readonly linea: LineaReceta;
  readonly servicio: ServicioAlimentos;
  readonly alCambiar: (linea: LineaReceta | undefined) => void;
  readonly alAnadir: (contenido: Contenido, cantidad: number) => void;
}

/** Se escribe una cantidad para empezar. Después se puede cambiar la de cada persona. */
function CantidadIngrediente({ linea, servicio, alCambiar, alAnadir }: PropiedadesCantidad) {
  const [mensaje, setMensaje] = useState<string>();
  const enviar = (evento: SyntheticEvent) => {
    evento.preventDefault();
    const leida = leerReceta([linea], '1');
    const ingrediente = leida?.receta.ingredientes[0];
    const alimento = leida?.alimentos[0];
    if (!ingrediente || !alimento) {
      setMensaje(TEXTOS.numeroMayorQueCero);
      return;
    }
    const { alimentoId, medida, cantidad } = ingrediente;
    servicio.guardarUsado(alimento).then(
      () => {
        alAnadir({ tipo: 'ALIMENTO', alimentoId, medida }, cantidad);
      },
      (error: unknown) => {
        setMensaje(mensajeDeError(error));
      },
    );
  };
  return (
    <form className="formulario" onSubmit={enviar}>
      <h3>{TEXTOS.semana.cantidadCadaUno}</h3>
      <LineasReceta
        lineas={[linea]}
        alCambiar={([nueva]) => {
          alCambiar(nueva);
        }}
      />
      {mensaje && <p role="alert">{mensaje}</p>}
      <button type="submit" className="boton">
        {TEXTOS.semana.anadir}
      </button>
    </form>
  );
}
