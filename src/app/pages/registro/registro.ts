import { Component, inject, signal, OnInit, DestroyRef } from '@angular/core';
import { ReactiveFormsModule, Validators, FormBuilder } from '@angular/forms';
import { PacienteService } from '../../services/paciente';
import { AbstractControl, ValidationErrors } from '@angular/forms';
import { MENSAJES_PACIENTE } from '../../constants/mensaje.constants';
import { Alerts } from '../../components/alerts/alerts';
import { exhaustMap, Subject, finalize, catchError, EMPTY, timeout, TimeoutError } from 'rxjs';
import { NuevoPaciente } from '../../models/paciente';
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
  private formBuilder = inject(FormBuilder)

  private mensajeRegistro = signal<string | null>(null);
  private cargandoRegistro = signal<boolean>(false);


  ngOnInit(): void {
    this.configurarRegistro();
    //this.probarFormularioAnidado();
  }
  
  // Practicando formularios anidados 
  formularioRegistroCompleto = this.formBuilder.group({
    paciente: this.formBuilder.group({
      nombre: this.formBuilder.nonNullable.control('', [Validators.required, validarEspacios]),
      especie: this.formBuilder.nonNullable.control('', [Validators.required, validarEspacios]),
      edad: this.formBuilder.nonNullable.control(0, [Validators.required, Validators.min(0)]), 
      vacunado: this.formBuilder.control<boolean | null>(null)
    }),
    propietario : this.formBuilder.group({
      nombre: this.formBuilder.nonNullable.control('', [Validators.required, validarEspacios]),
      telefono: this.formBuilder.nonNullable.control('', [Validators.required, Validators.pattern('^[0-9]{10}$')]),
      correo: this.formBuilder.nonNullable.control('', [Validators.required, Validators.email])
    })
  })

  probarFormularioAnidado(): void {
    console.log(this.formularioRegistroCompleto.getRawValue());

    // Asignando valores al formulario
    this.formularioRegistroCompleto.setValue({ 
      paciente: {nombre: 'Compi', especie: 'Canina', edad: 5, vacunado: false},
      propietario: {nombre: 'Jesus', telefono: '5610711800', correo: 'jesus123@gmail.com'}
    })

    // Obteniendo los valores del formulario y actualizando parcialmente el nombre
    console.log(this.formularioRegistroCompleto.getRawValue());
    this.formularioRegistroCompleto.patchValue({propietario: {nombre: 'Juan'}})
    console.log(this.formularioRegistroCompleto.getRawValue());
    
    // Validando el estatus de los formularios
    console.log(this.formularioRegistroCompleto.status);
    console.log(this.formularioRegistroCompleto.controls.paciente.status);
    console.log(this.formularioRegistroCompleto.controls.propietario.status);

    // Asignar un telefono invalido para probar que se vuelve invalido el grupo propietario
    this.formularioRegistroCompleto.patchValue({propietario: {telefono: '12345'}})
    console.log(this.formularioRegistroCompleto.status);
    console.log(this.formularioRegistroCompleto.controls.paciente.status);
    console.log(this.formularioRegistroCompleto.controls.propietario.status);
    console.log(this.formularioRegistroCompleto.controls.propietario.controls.telefono.errors)
    console.log(this.formularioRegistroCompleto.controls.propietario.controls.telefono.status)
    this.formularioRegistroCompleto.patchValue({propietario: {telefono: '5610711800'}})
    console.log(this.formularioRegistroCompleto.controls.propietario.controls.telefono.status)
    console.log(this.formularioRegistroCompleto.status);
    console.log(this.formularioRegistroCompleto.controls.paciente.status);
    console.log(this.formularioRegistroCompleto.controls.propietario.status);
    console.log(this.formularioRegistroCompleto.controls.propietario.controls.telefono.errors)

  }



  /* Añadimos un metodo para registrar un paciente y este mismo se comunica con las tarjetas de pacientes para alimentarlas
  Limpiamos el formulario quitandole espacios si es que los tiene antes del primer caracter y despues del ultimo */
  
  /* Practicando con exhaustMap para evitar que multiples clicks sobre el boton Registrar generen
  registros simultaneos mientras se procesa una solicitud*/

  registrarPaciente$ =  new Subject<NuevoPaciente>();
  
  configurarRegistro(): void{
    this.registrarPaciente$.pipe(
    exhaustMap(nuevoPaciente => {
      const saberEstadoPropietario: boolean = this.formularioRegistroCompleto.controls.propietario.disabled

      this.cargandoRegistro.set(true);
      this.formularioRegistroCompleto.disable();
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
          this.formularioRegistroCompleto.enable();
          if(saberEstadoPropietario === true){
            this.formularioRegistroCompleto.controls.propietario.disable();
          }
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
        this.formularioRegistroCompleto.controls.paciente.reset();
      }
    })
  }

  registrarPaciente(): void {
    if(!this.formularioRegistroCompleto.valid || this.cargandoRegistro()){
      return;
    }
    const datosFormulario = this.construirNuevoPaciente();

    this.registrarPaciente$.next(datosFormulario);
  }

  ocultarAlerta(): void {
    this.mensajeRegistro.set(null);
  }

  obtenerDatosRegistro(): void { 
    const datosRegistro = this.formularioRegistroCompleto.getRawValue();
    const datosPaciente = this.formularioRegistroCompleto.controls.paciente.getRawValue();
    const datosPropietario = this.formularioRegistroCompleto.controls.propietario.getRawValue();

    // Otra manera de acceder a los valores del formulario es a traves de la variable que obtiene informacion completa del mismo
    // const datosPaciente = datosRegistro.paciente
    // const datosPropietario = datosRegistro.propietario

    console.log(datosRegistro, datosPaciente, datosPropietario);
  }


  precargarPaciente(): void {
    if(!this.formularioRegistroCompleto.controls.paciente.enabled || this.cargandoRegistro()){
      return;
    }
    this.formularioRegistroCompleto.controls.paciente.setValue({nombre: 'Rabanito', especie: 'Felina', edad: 2, vacunado: false})
  }
  
  precargarPropietario(): void {
    if(!this.formularioRegistroCompleto.controls.propietario.enabled || this.cargandoRegistro()){
      return;
    }
    this.formularioRegistroCompleto.controls.propietario.setValue({nombre: 'Jesus', telefono: '5610711800', correo: 'jesus123@gmail.com'})
  }

  actualizarTelefono(): void {
    if(!this.formularioRegistroCompleto.controls.propietario.controls.telefono.enabled || this.cargandoRegistro()){
      return;
    }
    this.formularioRegistroCompleto.controls.propietario.controls.telefono.setValue('5531492755');
  }

  limpiarPaciente(): void { 
    if(!this.formularioRegistroCompleto.controls.paciente.enabled || this.cargandoRegistro()){
      return;
    }
    this.formularioRegistroCompleto.controls.paciente.reset();
  }

  limpiarPropietario(): void { 
    if(!this.formularioRegistroCompleto.controls.propietario.enabled || this.cargandoRegistro()){
      return;
    }
    this.formularioRegistroCompleto.controls.propietario.reset();
  }

  limpiarRegistroCompleto(): void { 
    if(!this.formularioRegistroCompleto.controls.propietario.enabled || this.cargandoRegistro()){
      return;
    }
    this.formularioRegistroCompleto.reset();
  }

  bloquearPropietario(): void {
    if(!this.formularioRegistroCompleto.controls.propietario.valid || this.cargandoRegistro()){
      return;
    }
    this.formularioRegistroCompleto.controls.propietario.disable();
  }

  desbloquearPropietario(): void {
    if(this.formularioRegistroCompleto.controls.propietario.enabled || this.cargandoRegistro()){
      return;
    }
    this.formularioRegistroCompleto.controls.propietario.enable();
  }
  
  construirNuevoPaciente(): NuevoPaciente {

    const nuevoPaciente = this.formularioRegistroCompleto.controls.paciente.getRawValue();
    nuevoPaciente.nombre = nuevoPaciente.nombre.trim();
    nuevoPaciente.especie = nuevoPaciente.especie.trim();

    return nuevoPaciente;
  }

 






}

