import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

interface PackageJson {
    scripts: Record<string, string>;
    devDependencies: Record<string, string>;
}

interface Lockfile {
    packages: Record<string, { devDependencies?: Record<string, string> }>;
}

const raizDoProjeto = process.cwd();

function lerArquivo(nomeDoArquivo: string) {
    return readFileSync(path.join(raizDoProjeto, nomeDoArquivo), "utf8");
}

function lerJson<T>(nomeDoArquivo: string): T {
    return JSON.parse(lerArquivo(nomeDoArquivo)) as T;
}

const packageJson = lerJson<PackageJson>("package.json");
const lockfile = lerJson<Lockfile>("package-lock.json");

describe("configuração do Prisma 7", () => {
    it("usa o nome padrão que o CLI do Prisma procura", () => {
        expect(existsSync(path.join(raizDoProjeto, "prisma.config.ts"))).toBe(true);
        expect(existsSync(path.join(raizDoProjeto, "prisma7.config.ts"))).toBe(false);
    });

    it("gera o client no postinstall para um clone limpo funcionar", () => {
        expect(packageJson.scripts.postinstall).toContain("prisma generate");
    });

    it("declara o dotenv importado pelo prisma.config.ts", () => {
        expect(packageJson.devDependencies.dotenv).toBeTruthy();
    });

    it("mantém o dotenv sincronizado no lockfile", () => {
        expect(lockfile.packages[""].devDependencies?.dotenv).toBe(
            packageJson.devDependencies.dotenv
        );
    });

    it("não versiona o client gerado, que precisa ser recriado no postinstall", () => {
        const linhasDoGitignore = lerArquivo(".gitignore").split(/\r?\n/);

        expect(linhasDoGitignore).toContain("/src/generated/prisma");
    });
});
