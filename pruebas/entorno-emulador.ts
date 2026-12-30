import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  connectFirestoreEmulator,
  doc,
  getFirestore,
  setDoc,
  type Firestore,
} from 'firebase/firestore';
import { HOGAR_ID } from '../src/infraestructura/firebase/configuracion';

const PROYECTO = 'demo-menu';
const SERVIDOR = 'http://127.0.0.1:8080';

const aplicaciones: FirebaseApp[] = [];

/** Abre la base como la vería esa cuenta. Sin cuenta, como un desconocido. */
export function abrirComo(correo?: string, verificado = true): Firestore {
  const token = correo && {
    sub: correo,
    email: correo,
    email_verified: verificado,
  };
  return abrir(token || undefined);
}

/** Abre la base sin aplicar las reglas, como la consola de Firebase. */
export function abrirComoConsola(): Firestore {
  return abrir('owner');
}

export async function prepararHogar(): Promise<void> {
  await fetch(`${SERVIDOR}/emulator/v1/projects/${PROYECTO}/databases/(default)/documents`, {
    method: 'DELETE',
  });
  await setDoc(doc(abrirComoConsola(), 'hogares', HOGAR_ID), {
    correos: { persona1: 'ana@example.com', persona2: 'luis@example.com' },
  });
}

export async function cerrarTodo(): Promise<void> {
  await Promise.all(aplicaciones.splice(0).map((aplicacion) => deleteApp(aplicacion)));
}

function abrir(
  token: string | { sub: string; email: string; email_verified: boolean } | undefined,
) {
  const aplicacion = initializeApp({ projectId: PROYECTO }, crypto.randomUUID());
  aplicaciones.push(aplicacion);
  const base = getFirestore(aplicacion);
  connectFirestoreEmulator(base, '127.0.0.1', 8080, token ? { mockUserToken: token } : {});
  return base;
}
