import { describe, expect, it } from 'vitest';
import { mascararCPF, mascararEmail } from './masker';

describe('mascararCPF', () => {
  it('esconde o início e os dígitos verificadores', () => {
    expect(mascararCPF('529.982.247-25')).toBe('***.982.247-**');
    expect(mascararCPF('52998224725')).toBe('***.982.247-**');
  });

  it('retorna vazio para entrada vazia', () => {
    expect(mascararCPF('')).toBe('');
  });

  it('retorna como está quando não tem tamanho de CPF', () => {
    expect(mascararCPF('123')).toBe('123');
  });
});

describe('mascararEmail', () => {
  it('esconde o meio do nome mantendo início, fim e domínio', () => {
    expect(mascararEmail('frederico@escola.com.br')).toBe('fr***o@escola.com.br');
  });

  it('trata nome curto', () => {
    expect(mascararEmail('ab@escola.com')).toBe('a***@escola.com');
  });

  it('retorna vazio para entrada vazia e como está sem arroba', () => {
    expect(mascararEmail('')).toBe('');
    expect(mascararEmail('sem-arroba')).toBe('sem-arroba');
  });
});
