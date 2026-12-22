import { TestBed } from '@angular/core/testing';
import { PacienteService } from './paciente';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { NuevoPaciente, Paciente } from '../models/paciente';

describe('PacienteService', () => {
  let service: PacienteService;
  let httpMock: HttpTestingController;
 
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), PacienteService] // Intercepta las peticiones HTTP
    });
    service = TestBed.inject(PacienteService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    // Verifica que no queden peticiones pendientes sin resolver
    httpMock.verify();
  })

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('Debe enviar una peticion POST con los datos del usuario y devolver la respuesta', () => {
    expect.assertions(4);

    const nuevoPaciente: NuevoPaciente = { nombre: 'Compi', especie: 'Perro', edad: 5, vacunado: true }
    const paciente: Paciente = { id: 11, nombre: 'Compi', especie: 'Perro', edad: 5, vacunado: true }

    // Ejecutamos el método y nos suscribimos 
    service.registrarPacienteAsync(nuevoPaciente).subscribe((respuesta) => {
      expect(respuesta).toEqual(paciente);
    })

    // Interceptamos la peticion hacia esa URL
    const req = httpMock.expectOne('https://jsonplaceholder.typicode.com/users');

    // Verificamos el metodo HTTP y el nuevo body enviado
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(nuevoPaciente);
    expect(req.request.headers.get('Content-Type')).toBe('application/json');

    // Simulamos la respuesta del servidor 
    req.flush( paciente, {
      status: 201,
      statusText: 'Created'
    });
  });

  it('debe manejar un error 500 en una peticion POST', () => {
    const nuevoPaciente: NuevoPaciente = { nombre: 'Juan', especie: 'Caballo', edad: 26, vacunado: false }
    let errorCapturado: any;

    // 1. Se ejecuta el metodo del servicio
    service.registrarPacienteAsync(nuevoPaciente).subscribe({
      next: () => {
        throw new Error('La peticion debería haber fallado con error 500')
      },
      error: (err) => {
        errorCapturado = err;
      },
    });

    // 2. Interceptas la peticion POST esperada
    const req = httpMock.expectOne('https://jsonplaceholder.typicode.com/users');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(nuevoPaciente);

    // 3. Simulas la respuesta con error 500
    req.flush(
      { mensaje: 'Error interno del servidor' }, // Cuerpo del error que devuelve el backend
      { status: 500, statusText: 'Internal Server Error'} // Metadatos HTTP 
    ); 

    // 4. Verificas cómo reaccionó el código 
    expect(errorCapturado.status).toBe(500);
    expect(errorCapturado.error.mensaje).toBe('Error interno del servidor');
    expect(errorCapturado).toBeInstanceOf(HttpErrorResponse);


  })
});
