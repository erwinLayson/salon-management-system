import { SALON_IMAGES } from "./salonAssets.ts";

export function SalonGallery() {
    return (
        <section className="bg-white py-14 sm:py-20">
            <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <div className="max-w-xl space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-salon-teal">
                        The Studio Experience
                    </p>
                    <h2 className="font-serif text-3xl font-semibold text-salon-charcoal sm:text-4xl">
                        A Calm Space Designed Around You
                    </h2>
                </div>

                {/* Editorial Multi-Proportion Gallery */}
                <div className="mt-10 grid gap-4 md:grid-cols-12">
                    <figure className="group relative overflow-hidden rounded-xl bg-salon-cream md:col-span-7">
                        <img
                            src={SALON_IMAGES.heroSalon}
                            alt="Bright styling stations with deep teal chairs and warm natural sunlight"
                            loading="lazy"
                            width={1200}
                            height={800}
                            className="aspect-[16/10] h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-salon-charcoal/65 via-salon-charcoal/20 to-transparent p-4 text-sm font-medium text-white">
                            Sunlit Styling Studio
                        </figcaption>
                    </figure>

                    <figure className="group relative overflow-hidden rounded-xl bg-salon-cream md:col-span-5">
                        <img
                            src={SALON_IMAGES.galleryAtmosphere}
                            alt="Minimalist stone wash basin and warm cream cotton towels in the relaxation corner"
                            loading="lazy"
                            width={1000}
                            height={750}
                            className="aspect-[4/3] h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] md:aspect-auto"
                        />
                        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-salon-charcoal/65 via-salon-charcoal/20 to-transparent p-4 text-sm font-medium text-white">
                            Wash &amp; Relaxation Lounge
                        </figcaption>
                    </figure>

                    <figure className="group relative overflow-hidden rounded-xl bg-salon-cream md:col-span-4">
                        <img
                            src={SALON_IMAGES.serviceHair}
                            alt="Glossy hair waves finished by hand in natural daylight"
                            loading="lazy"
                            width={800}
                            height={600}
                            className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-salon-charcoal/65 via-salon-charcoal/20 to-transparent p-4 text-sm font-medium text-white">
                            Signature Hair Craft
                        </figcaption>
                    </figure>

                    <figure className="group relative overflow-hidden rounded-xl bg-salon-cream md:col-span-4">
                        <img
                            src={SALON_IMAGES.serviceNails}
                            alt="Clean neutral manicure resting on soft cream linen"
                            loading="lazy"
                            width={800}
                            height={600}
                            className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-salon-charcoal/65 via-salon-charcoal/20 to-transparent p-4 text-sm font-medium text-white">
                            Detail-Focused Nail Care
                        </figcaption>
                    </figure>

                    <figure className="group relative overflow-hidden rounded-xl bg-salon-cream md:col-span-4">
                        <img
                            src={SALON_IMAGES.serviceSkin}
                            alt="Warm ceramic bowls, facial serum, and rolled cotton towels for skin rituals"
                            loading="lazy"
                            width={800}
                            height={600}
                            className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-salon-charcoal/65 via-salon-charcoal/20 to-transparent p-4 text-sm font-medium text-white">
                            Calm Skin &amp; Facial Rituals
                        </figcaption>
                    </figure>
                </div>
            </div>
        </section>
    );
}
