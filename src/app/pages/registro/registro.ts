import { Component, inject, signal, OnInit, DestroyRef } from '@angular/core';
import { ReactiveFormsModule, FormControl, FormGroup, Validators } from '@angular/forms';
import { PacienteService } from '../../services/paciente';
import { AbstractControl, ValidationErrors } from '@angular/forms';
import { MENSAJES_PACIENTE } from '../../constants/mensaje.constants';
import { Alerts } from '../../components/alerts/alerts';
import { exhaustMap, Subject, subscribeOn, takeUntil, of, finalize, catchError, EMPTY, timeout, TimeoutError } from 'rxjs';
import { NuevoPaciente, Paciente } from '../../models/paciente';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

/*Creando un validator personalizado para evitar que existan espacios en los campos del formulario*/
  export function validarEspacios(control: AbstractControl): ValidationErrors | null {
    const texto = control.value;

    if(typeof texto !== 'string'){
      return { noString: true};
    }

    if(texto.trim().length === 0){
      return { soloEspacios: true };
    }
    return null;
  }


@Component({
  imports: [ReactiveFormsModule, Alerts],
  selector: 'app-registro',
  styleUrl: './registro.css',
  templateUrl: './registro.html',
})
export class Registro implements OnInit{

  private pacienteService = inject(PacienteService)
  private destroyRef = inject(DestroyRef)

  private mensajeRegistro = signal<string | null>(null);
  private cargandoRegistro = signal<boolean>(false);


  ngOnInit(): void {
    this.configurarRegistro();
  }

  formularioPaciente = new FormGroup({
    nombre: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, validarEspacios]
    }),
    especie: new FormControl('', {
      nonNullable: true, 
      validators: [Validators.required, validarEspacios]
    }),
    edad: new FormControl(0, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(0)]}),
    vacunado: new FormControl<boolean | null>(null)
  });

  /* Añadimos un metodo para registrar un paciente y este mismo se comunica con las tarjetas de pacientes para alimentarlas
  Limpiamos el formulario quitandole espacios si es que los tiene antes del primer caracter y despues del ultimo */
  
  /* Practicando con exhaustMap para evitar que multiples clicks sobre el boton Registrar generen
  registros simultaneos mientras se procesa una solicitud*/

  registrarPaciente$ =  new Subject<NuevoPaciente>();
  
  configurarRegistro(): void{
    this.registrarPaciente$.pipe(
    exhaustMap(nuevoPaciente => {
      this.cargandoRegistro.set(true);
      this.formularioPaciente.disable();
      this.mensajeRegistro.set(`${MENSAJES_PACIENTE.REGISTRO_PACIENTE}`);
      return this.pacienteService.registrarPacienteAsync(nuevoPaciente).pipe(
        timeout(5000),
        catchError((error) => {
          if(error instanceof TimeoutError){
            this.mensajeRegistro.set(`${MENSAJES_PACIENTE.ERROR_TIEMPO_ESPERA}`)
          } else{
            this.mensajeRegistro.set(`${MENSAJES_PACIENTE.ERROR_REGISTRO} Nombre:${nuevoPaciente.nombre}`)
          }
          console.error('Ocurrio un error en la ejecucion del registro', error);
          return EMPTY;
        }),
        finalize(() =>{
          this.cargandoRegistro.set(false);
          this.formularioPaciente.enable(); 
        })
      )
    }),
    takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: (pacienteRecibido) => {
        console.log(this.cargandoRegistro());
        const nombre = pacienteRecibido.nombre;
        const id = pacienteRecibido.id
        console.log('El paciente recibido es: ', nombre, id);
        this.mensajeRegistro.set(`${MENSAJES_PACIENTE.REGISTRO_EXITOSO} Con Nombre: ${nombre} y con el ID asignado: ${id}`);
        this.formularioPaciente.reset();
      }
    })
  }

  registrarPaciente(): void {
    if(!this.formularioPaciente.valid || this.cargandoRegistro()){
      return;
    }
    const datosFormulario = this.formularioPaciente.getRawValue();
    datosFormulario.nombre = datosFormulario.nombre.trim();
    datosFormulario.especie = datosFormulario.especie.trim();
    this.registrarPaciente$.next(datosFormulario);
  }

  ocultarAlerta(): void {
    this.mensajeRegistro.set(null);
  }

  







}

