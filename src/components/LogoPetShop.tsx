import { faPaw } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";

interface LogoPetShopProps {
    tamanho?: "compacta" | "media";
    className?: string;
}

export function LogoPetShop({
    tamanho = "compacta",
    className = "",
}: LogoPetShopProps) {
    const tamanhoMedio = tamanho === "media";

    return (
        <Link
            href="/"
            aria-label="PetShop Store - Página inicial"
            className={`inline-flex items-center ${tamanhoMedio ? "gap-2.5" : "gap-2"} no-underline select-none group ${className}`}
        >
            <span
                aria-hidden="true"
                className={`inline-flex items-center justify-center rounded-xl bg-botao-destaque text-white shadow-sm [transition:transform_0.2s,background-color_0.2s] group-hover:bg-destaque-hover group-hover:scale-105 ${
                    tamanhoMedio ? "w-10 h-10 text-[1.15rem]" : "w-7 h-7 md:w-8 md:h-8 text-[0.85rem] md:text-[0.95rem]"
                }`}
            >
                <FontAwesomeIcon icon={faPaw} />
            </span>
            <span
                className={`font-titulos font-bold leading-none tracking-tight ${
                    tamanhoMedio ? "text-[1.75rem]" : "text-[1.05rem] md:text-[1.25rem]"
                }`}
            >
                <span className="text-item-menu">PetShop</span>{" "}
                <span className="text-botao-destaque">Store</span>
            </span>
        </Link>
    );
}
