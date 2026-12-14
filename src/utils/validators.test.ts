import { describe, expect, it } from 'vitest';
import { formatarCNPJ, formatarCPF, validarCNPJ, validarCPF } from './validators';

describe('validarCPF', () => {
  it('aceita CPF válido com ou sem máscara', () => {
    expect(validarCPF('529.982.247-25')).toBe(true);
    expect(validarCPF('52998224725')).toBe(true);
  });

  it('rejeita CPF com dígito verificador errado', () => {
    expect(validarCPF('529.982.247-24')).toBe(false);
  });

  it('rejeita sequência repetida e tamanho errado', () => {
    expect(validarCPF('111.111.111-11')).toBe(false);
    expect(validarCPF('123')).toBe(false);
    expect(validarCPF('')).toBe(false);
  });
});

describe('validarCNPJ', () => {
  it('aceita CNPJ válido com ou sem máscara', () => {
    expect(validarCNPJ('11.222.333/0001-81')).toBe(true);
    expect(validarCNPJ('11222333000181')).toBe(true);
  });

  it('rejeita CNPJ com dígito verificador errado', () => {
    expect(validarCNPJ('11.222.333/0001-82')).toBe(false);
  });

  it('rejeita sequência repetida e tamanho errado', () => {
    expect(validarCNPJ('11.111.111/1111-11')).toBe(false);
    expect(validarCNPJ('123')).toBe(false);
    expect(validarCNPJ('')).toBe(false);
  });
});

describe('formatarCPF', () => {
  it('aplica a máscara progressivamente', () => {
    expect(formatarCPF('529')).toBe('529');
    expect(formatarCPF('5299')).toBe('529.9');
    expect(formatarCPF('52998224725')).toBe('529.982.247-25');
  });

  it('ignora caracteres não numéricos e limita o tamanho', () => {
    expect(formatarCPF('529.982.247-25999')).toBe('529.982.247-25');
    expect(formatarCPF('abc')).toBe('');
  });
});

describe('formatarCNPJ', () => {
  it('aplica a máscara completa', () => {
    expect(formatarCNPJ('11222333000181')).toBe('11.222.333/0001-81');
  });

  it('ignora caracteres não numéricos e limita o tamanho', () => {
    expect(formatarCNPJ('11.222.333/0001-81999')).toBe('11.222.333/0001-81');
    expect(formatarCNPJ('abc')).toBe('');
  });
});
