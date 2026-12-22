import { Injectable, inject, signal } from '@angular/core';
import { Paciente } from '../models/paciente';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, delay, map, of, throwError, NEVER} from 'rxjs';
import { UsuarioApi } from '../models/usuarioapi';
import { NuevoPaciente } from '../models/paciente';

@Injectable({
    providedIn: 'root'
})

export class PacienteService{

    private http = inject(HttpClient);

    private pacientesRegistrados = signal<Paciente[]>([])

    listaPacientes : Paciente[] = [
        { id: 1, nombre: 'Compi', especie: 'Perro', edad: 4, vacunado: true },
        { id: 2, nombre: 'AntiCompi', especie: 'Gato', edad: 3, vacunado: false },
        { id: 3, nombre: 'Juan', especie: 'Juan', edad: 26, vacunado: null }
    ]

    obtenerPacientes(): Observable<Paciente[]> {
        return this.http.get<UsuarioApi[]>(
            'https://jsonplaceholder.typicode.com/users'
        ).pipe(
            map(usuarios => {
                const pacientes = usuarios.map( usuario => (
                    this.convertirUsuarioAPaciente(usuario)
                ));
                return pacientes;
            })
        );
    }
 
    private convertirUsuarioAPaciente(usuario: UsuarioApi): Paciente {
        return {
            id: usuario.id,
            nombre: usuario.name,
            especie: 'Perro',
            edad: 4,
            vacunado: true
        }
    }

    obtenerPacientesPorId(id: number): Observable<Paciente>{
        return this.http.get<UsuarioApi>(`https://jsonplaceholder.typicode.com/users/${id}`
        ).pipe(
            map(usuario => {
                return this.convertirUsuarioAPaciente(usuario)
            })
        )
    }

    registrarPaciente(nuevoPaciente: NuevoPaciente): Paciente {
        const nuevoId = Math.max(
            10,
            ...this.pacientesRegistrados().map(paciente => paciente.id)
        ) + 1;

        const pacienteCompleto: Paciente = {
            id: nuevoId,
            ...nuevoPaciente
        };
        console.log('Paciente completo con ID: ', pacienteCompleto)
        this.pacientesRegistrados.update(
            pacienteActual => [...pacienteActual, pacienteCompleto]
        );

        return pacienteCompleto;

    }

    obtenerPacientesRegistrados(): Paciente[] {
        return this.pacientesRegistrados();
    }

    /* Practicando peticiones asincronas */
    /* Comentando el metodo ya que se implementará con metodo HTTP Post
    registrarPacienteAsync(nuevoPaciente: NuevoPaciente): Observable<Paciente>{
        if(nuevoPaciente.nombre === 'espera'){
            return NEVER;
        }
        return of(nuevoPaciente).pipe(delay(3000),
        map(paciente => {
            if(paciente.nombre === 'error'){
                throw new Error('Error simulado')
            }
            return this.registrarPaciente(paciente)
        })
       )
    } */


    registrarPacienteAsync(nuevoPaciente: NuevoPaciente): Observable<Paciente>{
        const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
        return this.http.post<Paciente>('https://jsonplaceholder.typicode.com/users', nuevoPaciente, { headers });
    }

    actualizarPacienteParcial(id: number, cambios: Partial<NuevoPaciente>): Observable<Paciente> {
        return this.http.patch<Paciente>(`https://jsonplaceholder.typicode.com/users/${id}`, cambios);
    }

    actualizarPaciente(id: number, actualizacion: NuevoPaciente): Observable<Paciente>{
        return this.http.put<Paciente>(`https://jsonplaceholder.typicode.com/users/${id}`, actualizacion) 
    }

    eliminarPaciente(id:number): Observable<void>{
        return this.http.delete<void>(`https://jsonplaceholder.typicode.com/users/${id}`)
    }


}
