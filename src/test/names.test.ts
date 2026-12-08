import { describe, expect, it } from 'vitest';
import { fullNameField, isDisposableEmail, isValidName, emailField } from '@/lib/validation';

describe('noms et prénoms : lettres uniquement', () => {
  it.each(['Amal', 'El Idrissi', 'Aït-Ali', "N'Diaye", 'Hélène', 'عبد الله', 'أمل', 'Ben  Moussa'])('accepte « %s »', (v) => {
    expect(isValidName(v)).toBe(true);
  });
  it.each(['', 'A', '123', 'Amal2', 'Amal!', '@@', 'Amal_Dmz', '-Amal', 'Amal-', 'x.y'])('refuse « %s »', (v) => {
    expect(isValidName(v)).toBe(false);
  });
  it('le nom complet demande prénom + nom', () => {
    expect(fullNameField.safeParse('Amal').success).toBe(false);
    expect(fullNameField.safeParse('Amal Dahmazi').success).toBe(true);
    expect(fullNameField.safeParse('أمل الدحمازي').success).toBe(true);
  });
});

describe('adresse e-mail', () => {
  it('refuse les adresses jetables', () => {
    expect(isDisposableEmail('test@yopmail.com')).toBe(true);
    expect(isDisposableEmail('Test@Mailinator.com')).toBe(true);
    expect(isDisposableEmail('club@gmail.com')).toBe(false);
    expect(emailField.safeParse('x@yopmail.com').success).toBe(false);
  });
  it('refuse les formats invalides', () => {
    expect(emailField.safeParse('abc').success).toBe(false);
    expect(emailField.safeParse('abc@gmail').success).toBe(false);
    expect(emailField.safeParse('nom.prenom@gmail.com').success).toBe(true);
  });
});
