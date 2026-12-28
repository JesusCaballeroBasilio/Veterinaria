import { TestBed } from '@angular/core/testing';
import { PacienteService } from './paciente';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { NuevoPaciente, Paciente } from '../models/paciente';
import { ReplaySubject } from 'rxjs';
import { afterNextRender } from '@angular/core';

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

  it('debe actualizar parcialmente un Paciente', () => {
    expect.assertions(3);

    const pacienteActualizado: Paciente = { id: 2, nombre: "Rabanito", especie: "Canina", edad: 5, vacunado: true}
    const cambioNombre: Partial<NuevoPaciente> = {"nombre": "Rabanito"}


    service.actualizarPacienteParcial(2, cambioNombre).subscribe((respuesta) => {
      expect(respuesta).toEqual(pacienteActualizado)
    })

    // Interceptamos la peticion hacia esa URL
    const req = httpMock.expectOne('https://jsonplaceholder.typicode.com/users/2');

    // Verificamos el metodo HTTP y el nuevo body enviado
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(cambioNombre);

    // Simulamos la respuesta del servidor 
    req.flush( pacienteActualizado, {
      status: 200,
      statusText: 'OK'
    });
  })

  it('Debe actualizar completamente un paciente', () => {
    expect.assertions(3);
    const actualizacion: NuevoPaciente = { nombre: "Juan", especie: "Caballo", edad: 5, vacunado: true}
    const pacienteActualizadoPut: Paciente = { id: 3, ...actualizacion }
    


    // Llamamos al metodo del servicio y nos suscribimos
    service.actualizarPaciente(3, actualizacion).subscribe((respuesta) => {
      expect(respuesta).toEqual(pacienteActualizadoPut);
    });

    // Interceptamos la peticion esperada 

    const req = httpMock.expectOne('https://jsonplaceholder.typicode.com/users/3');

    // Validamos que sea el metodo PUT y que envie el body correcto 
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(actualizacion);

    // Simulamos la respuesta del servidor 
    req.flush(pacienteActualizadoPut, {
      status: 200,
      statusText: 'OK'
    });
  });

  it('Arrojar un error 404 cuando un paciente no existe', () => {
    const pacientePrueba: Partial<NuevoPaciente> = { nombre: "Firulais" }
    let errorCapturado: unknown;

    // Llamamos al metodo del servicio y nos suscribimos
    service.actualizarPacienteParcial(999, pacientePrueba).subscribe({
      next: () => {
        throw new Error('La peticion debería haber fallado con error 404')
      },
      error: (err) => {
        errorCapturado = err;
      },
    })

    // 2. Interceptas la peticion PATCH esperada
    const req = httpMock.expectOne('https://jsonplaceholder.typicode.com/users/999');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(pacientePrueba);

    // 3. Simulas la respuesta con error 404
    req.flush(
      { mensaje: 'No fué posible actualizar al Paciente' }, // Cuerpo del error que devuelve el backend
      { status: 404, statusText: 'Not Found'} // Metadatos HTTP 
    ); 

    // 4. Verificas cómo reaccionó el código 
    expect(errorCapturado).toBeInstanceOf(HttpErrorResponse);
    if(errorCapturado instanceof HttpErrorResponse){
      expect(errorCapturado.status).toBe(404);
      expect(errorCapturado.error.mensaje).toBe('No fué posible actualizar al Paciente');
    }
  })

  it('debe eliminar un paciente', () => {
    expect.assertions(3);

    service.eliminarPaciente(5).subscribe((respuesta) => {
      expect(respuesta).toBeNull();
    });


    const req = httpMock.expectOne('https://jsonplaceholder.typicode.com/users/5')

    expect(req.request.method).toBe('DELETE');
    expect(req.request.body).toBeNull();

    req.flush(null, {
      status: 204,
      statusText: 'No Content'
    })
  })

  it('Debe arrojar un error 404', () => {
    let errorCapturado: unknown;
     
    service.eliminarPaciente(999).subscribe({
      next: () => {
        throw new Error('La peticion debería haber fallado con error 404')
      }, 
      error: (err) => {
        errorCapturado = err;
      }
    })

    // Se intercepta la peticion DELETE esperada

    const req = httpMock.expectOne('https://jsonplaceholder.typicode.com/users/999');
    expect(req.request.method).toBe('DELETE');
    expect(req.request.body).toBeNull();

    req.flush({mensaje: 'No fué posible encontrar el contenido.'}, 
      {
      status: 404,
      statusText: 'Not Found'
    },)
    
    expect(errorCapturado).toBeInstanceOf(HttpErrorResponse);
    if(errorCapturado instanceof HttpErrorResponse){
      expect(errorCapturado.status).toBe(404);
      expect(errorCapturado.error.mensaje).toBe('No fué posible encontrar el contenido.');
    }

    

  })


});
