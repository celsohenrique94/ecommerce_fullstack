-- CreateTable
CREATE TABLE "limite_assistente" (
    "ip" TEXT NOT NULL,
    "quantidade" SMALLINT NOT NULL,
    "inicio_da_janela" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "pk_limite_assistente" PRIMARY KEY ("ip")
);
