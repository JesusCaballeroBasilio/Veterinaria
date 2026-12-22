import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Registro } from './registro';
import { validarEspacios } from './registro';
import { FormControl, NonNullableFormBuilder, Validators } from '@angular/forms';

describe('Registro', () => {
  let component: Registro;
  let fixture: ComponentFixture<Registro>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Registro],
    }).compileComponents();

    fixture = TestBed.createComponent(Registro);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('validarEspacios', () => {
  it('should accept a valid name', () => {
    const nombre = new FormControl('Paola', {
      validators: [validarEspacios]
    })
    expect(nombre.valid).toBeTruthy();
    expect(nombre.errors).toBeNull();
  })

  it('reject null values', () => {
    const nombreNull = new FormControl( null, { 
      validators: [validarEspacios]
    })
    expect(nombreNull.invalid).toBe(true);
    expect(nombreNull.errors).toEqual({ noString: true });
    })

  it('reject true values', () => {
    const nombreTrue = new FormControl( true, {
      validators: [validarEspacios]
    })
    expect(nombreTrue.invalid).toBe(true);
    expect(nombreTrue.errors).toEqual({ noString: true })
  })

  it('reject undefined values', () => {
    const nombreUndefined = new FormControl<string | null | undefined>(undefined, {
      validators: [validarEspacios]
    })
    nombreUndefined.setValue(undefined);
    expect(nombreUndefined.value).toBeUndefined();
    expect(nombreUndefined.errors).toEqual({ noString: true});
    expect(nombreUndefined.invalid).toBe(true);


  })
  





});
