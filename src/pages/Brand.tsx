import { Helmet } from "react-helmet-async";
import { Download } from "lucide-react";
import Layout from "@/components/layout/Layout";

type FileLink = { label: string; href: string };

type AssetGroup = {
  title: string;
  description: string;
  files: FileLink[];
};

const brand = (name: string) => `/brand/${name}`;

const KIT_HREF = brand("cook-a-look-brand-kit.zip");

const assetGroups: AssetGroup[] = [
  {
    title: "Logo · black",
    description: "Transparent background. For light backgrounds.",
    files: [
      { label: "SVG", href: brand("cook-a-look-logo-black.svg") },
      { label: "EPS", href: brand("cook-a-look-logo-black.eps") },
      { label: "PNG 512", href: brand("cook-a-look-logo-black-512.png") },
      { label: "PNG 1024", href: brand("cook-a-look-logo-black-1024.png") },
      { label: "PNG 2600", href: brand("cook-a-look-logo-black-2600.png") },
    ],
  },
  {
    title: "Logo · white",
    description: "Transparent background. For dark backgrounds and photos.",
    files: [
      { label: "SVG", href: brand("cook-a-look-logo-white.svg") },
      { label: "EPS", href: brand("cook-a-look-logo-white.eps") },
      { label: "PNG 512", href: brand("cook-a-look-logo-white-512.png") },
      { label: "PNG 1024", href: brand("cook-a-look-logo-white-1024.png") },
      { label: "PNG 2600", href: brand("cook-a-look-logo-white-2600.png") },
    ],
  },
  {
    title: "Logo on a solid background",
    description: "For places that need a filled image, such as slides or documents.",
    files: [
      { label: "Black on white", href: brand("cook-a-look-logo-black-on-white-2600.png") },
      { label: "White on black", href: brand("cook-a-look-logo-white-on-black-2600.png") },
    ],
  },
  {
    title: "Sunglasses icon",
    description: "The mark on its own, transparent background. For favicons, watermarks and small spaces.",
    files: [
      { label: "Black SVG", href: brand("cook-a-look-icon-black.svg") },
      { label: "Black PNG", href: brand("cook-a-look-icon-black-1024.png") },
      { label: "White SVG", href: brand("cook-a-look-icon-white.svg") },
      { label: "White PNG", href: brand("cook-a-look-icon-white-1024.png") },
    ],
  },
  {
    title: "Profile picture",
    description: "Square, 1080 × 1080. For Instagram and other social profiles.",
    files: [
      { label: "White on black", href: brand("cook-a-look-profile-white-on-black-1080.png") },
      { label: "Black on white", href: brand("cook-a-look-profile-black-on-white-1080.png") },
    ],
  },
];

const fileName = (href: string) => href.split("/").pop() ?? href;

const Brand = () => {
  return (
    <Layout>
      <Helmet>
        <title>Press Kit & Brand Assets | Cook A Look</title>
        <meta
          name="description"
          content="Download the Cook A Look logo in black and white, as SVG, EPS, and transparent PNG, for editorial, press, and promotional use."
        />
        <link rel="canonical" href="https://www.cookalook.com/brand" />
      </Helmet>

      <h1 className="sr-only">Cook A Look Press Kit & Brand Assets</h1>

      <section className="container mx-auto px-6 lg:px-8 py-20 lg:py-28">
        <div className="max-w-2xl">
          <p className="font-sans text-xs tracking-[0.18em] uppercase text-muted-foreground mb-4">
            Press Kit
          </p>
          <h2 className="font-serif text-4xl lg:text-5xl text-primary mb-6">
            Brand Assets
          </h2>
          <p className="font-sans text-base text-muted-foreground leading-relaxed">
            Download the Cook A Look logo for editorial, press, and approved
            promotional use. Please preserve the original proportions and clear
            space, and do not alter the colors or composition.
          </p>
        </div>

        <a
          href={KIT_HREF}
          download={fileName(KIT_HREF)}
          className="mt-10 inline-flex h-12 items-center gap-2 bg-primary px-6 font-sans text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-200 ease-out active:scale-[0.98] can-hover:hover:bg-charcoal"
        >
          <Download size={16} aria-hidden="true" />
          Download the full kit (ZIP)
        </a>

        {/* Logo previews: the checkerboard shows the transparent background */}
        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-6">
          <figure className="m-0">
            <div className="flex min-h-[180px] items-center justify-center border border-border bg-background p-8 sm:p-12">
              <img src={brand("cook-a-look-logo-black.svg")} alt="Cook A Look logo in black" className="w-full max-w-[300px]" />
            </div>
            <figcaption className="mt-2 font-sans text-sm text-muted-foreground">Black, for light backgrounds</figcaption>
          </figure>
          <figure className="m-0">
            <div className="flex min-h-[180px] items-center justify-center bg-primary p-8 sm:p-12">
              <img src={brand("cook-a-look-logo-white.svg")} alt="Cook A Look logo in white" className="w-full max-w-[300px]" />
            </div>
            <figcaption className="mt-2 font-sans text-sm text-muted-foreground">White, for dark backgrounds</figcaption>
          </figure>
          <figure className="m-0">
            <div className="flex min-h-[180px] items-center justify-center border border-border bg-[length:16px_16px] bg-[conic-gradient(#e7e2d8_25%,#fff_0_50%,#e7e2d8_0_75%,#fff_0)] p-8 sm:p-12">
              <img src={brand("cook-a-look-logo-black.svg")} alt="Cook A Look logo on a transparent background" className="w-full max-w-[300px]" />
            </div>
            <figcaption className="mt-2 font-sans text-sm text-muted-foreground">Transparent background on every logo file</figcaption>
          </figure>
        </div>

        {/* Downloads */}
        <div className="mt-16">
          <h3 className="font-serif text-2xl text-primary mb-6">Downloads</h3>
          <div className="divide-y divide-border border-t border-b border-border">
            {assetGroups.map((group) => (
              <div key={group.title} className="flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between md:gap-8">
                <div className="min-w-0 md:max-w-sm">
                  <div className="font-serif text-lg text-primary">{group.title}</div>
                  <div className="font-sans text-sm text-muted-foreground mt-1">{group.description}</div>
                </div>
                <div className="flex flex-wrap gap-2 md:justify-end">
                  {group.files.map((file) => (
                    <a
                      key={file.href}
                      href={file.href}
                      download={fileName(file.href)}
                      className="inline-flex h-10 items-center gap-1.5 border border-border bg-background px-3 font-sans text-sm text-primary transition-colors can-hover:hover:border-foreground"
                    >
                      <Download size={14} aria-hidden="true" />
                      {file.label}
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Usage guidelines */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-2 gap-12 max-w-4xl">
          <div>
            <h3 className="font-serif text-2xl text-primary mb-4">Clear Space</h3>
            <p className="font-sans text-sm text-muted-foreground leading-relaxed">
              Maintain padding around the logo equal to at least the height of
              the sunglasses icon. Do not crowd it with other graphics or text.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-2xl text-primary mb-4">Color</h3>
            <p className="font-sans text-sm text-muted-foreground leading-relaxed">
              Use the black logo on light backgrounds and the white logo on
              dark backgrounds or photos. Do not recolor the logo or apply
              gradients, shadows, or effects.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-2xl text-primary mb-4">Naming</h3>
            <p className="font-sans text-sm text-muted-foreground leading-relaxed">
              Always write the brand as <strong>Cook A Look</strong>. Do not
              abbreviate, hyphenate, or alter capitalization.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-2xl text-primary mb-4">Questions</h3>
            <p className="font-sans text-sm text-muted-foreground leading-relaxed">
              For partnership inquiries or custom asset requests, contact{" "}
              <a
                href="mailto:support@cookalook.com"
                className="underline underline-offset-4 hover:text-primary"
              >
                support@cookalook.com
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </Layout>
  );
};

export default Brand;
