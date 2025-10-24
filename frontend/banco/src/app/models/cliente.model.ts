export interface Cliente {
  clienteId: number;
  nombre: string;
  genero: 'M' | 'F';
  edad: number;
  identificacion: string;
  direccion: string;
  telefono: string;
  personaEstado: boolean;
  clienteEstado: boolean;
  password?: string; // Optional as it's only used during creation
}
