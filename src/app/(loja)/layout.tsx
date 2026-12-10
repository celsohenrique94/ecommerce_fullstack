import { EstruturaLoja } from "@/components/EstruturaLoja";

export default function LayoutLoja({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return <EstruturaLoja>{children}</EstruturaLoja>;
}
