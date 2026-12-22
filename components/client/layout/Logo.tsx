import Image from "@/components/ui/AppImage";
import Link from "@/libs/router";
import { useTranslation } from "react-i18next";

type LogoSize = "medium" | "small";

interface LogoProps {
  size?: LogoSize;
  href?: string;
  textClassName?: string;
}

const sizeConfig: Record<
  LogoSize,
  { imgSize: number; fontSize: string; src: string }
> = {
  medium: {
    imgSize: 40,
    fontSize: "40px",
    src: "/logo.png",
  },
  small: {
    imgSize: 25,
    fontSize: "25px",
    src: "/logo.png",
  },
};

const Logo = ({ size = "medium", href = "/", textClassName }: LogoProps) => {
  const { t } = useTranslation();
  const { imgSize, fontSize, src } = sizeConfig[size];

  return (
    <Link
      href={href}
      className="flex shrink-0 flex-row items-center"
      style={{ gap: "10px" }}
    >
      <Image src={src} alt={t("EcoLink Logo")} width={imgSize} height={imgSize} />
      <span
        className={textClassName}
        style={{
          fontFamily: "var(--font-logo)",
          fontSize,
          lineHeight: 1,
        }}
      >
        EcoLink
      </span>
    </Link>
  );
};

export default Logo;
