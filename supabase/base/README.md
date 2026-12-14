# Base do banco

Schema inicial do Gestão Pro, aplicado nesta ordem antes das migrations:

1. `schema.sql`
2. `fase1_academico.sql`
3. `fase1_diario.sql`
4. `fase2_financeiro.sql`
5. `lgpd_setup.sql`
6. `production_setup.sql`

Depois da base, as evoluções ficam em `supabase/migrations/`, fonte única de verdade.
Os testes de RLS aplicam esta mesma ordem.
