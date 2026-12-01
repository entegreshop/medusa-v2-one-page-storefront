"use client"

import { HttpTypes } from "@medusajs/types"
import Image from "next/image"
import { useState, useRef } from "react"

type ImageGalleryProps = {
  images: HttpTypes.StoreProductImage[]
  productTitle?: string
}

const ImageGallery = ({ images, productTitle }: ImageGalleryProps) => {
  const [activeIndex, setActiveIndex] = useState(0)
  const carouselRef = useRef<HTMLDivElement>(null)
  const thumbListRef = useRef<HTMLDivElement>(null)

  if (!images || images.length === 0) {
    return (
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-400">
        Görsel Bulunmuyor
      </div>
    )
  }

  const scrollThumbnailIntoView = (index: number) => {
    if (!thumbListRef.current) return
    const thumbButtons = thumbListRef.current.querySelectorAll("button[data-thumb-idx]")
    const targetBtn = thumbButtons[index] as HTMLElement | undefined
    if (targetBtn) {
      targetBtn.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "nearest",
      })
    }
  }

  const scrollTo = (index: number) => {
    setActiveIndex(index)
    if (carouselRef.current) {
      const scrollLeft = carouselRef.current.clientWidth * index
      carouselRef.current.scrollTo({ left: scrollLeft, behavior: "smooth" })
    }
    scrollThumbnailIntoView(index)
  }

  const handlePrev = () => {
    const nextIndex = activeIndex === 0 ? images.length - 1 : activeIndex - 1
    scrollTo(nextIndex)
  }

  const handleNext = () => {
    const nextIndex = activeIndex === images.length - 1 ? 0 : activeIndex + 1
    scrollTo(nextIndex)
  }

  const handleThumbScrollUp = () => {
    const nextIndex = activeIndex === 0 ? images.length - 1 : activeIndex - 1
    scrollTo(nextIndex)
    if (thumbListRef.current) {
      thumbListRef.current.scrollBy({ top: -120, behavior: "smooth" })
    }
  }

  const handleThumbScrollDown = () => {
    const nextIndex = activeIndex === images.length - 1 ? 0 : activeIndex + 1
    scrollTo(nextIndex)
    if (thumbListRef.current) {
      thumbListRef.current.scrollBy({ top: 120, behavior: "smooth" })
    }
  }

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget
    const index = Math.round(container.scrollLeft / container.clientWidth)
    if (index !== activeIndex) {
      setActiveIndex(index)
      scrollThumbnailIntoView(index)
    }
  }

  return (
    <div
      className={`relative flex flex-col-reverse gap-3 ${
        images.length > 1 ? "medium:block medium:pl-[104px]" : ""
      }`}
    >
      {/* Thumbnail Column (Desktop: constrained strictly to Main Image height with Up/Down arrows; Mobile: horizontal strip below Main Image) */}
      {images.length > 1 && (
        <div className="w-full medium:w-[90px] medium:absolute medium:left-0 medium:top-0 medium:bottom-0 medium:h-full flex flex-row medium:flex-col items-center gap-1.5 flex-shrink-0">
          {/* Desktop Up Arrow */}
          <button
            type="button"
            onClick={handleThumbScrollUp}
            aria-label="Yukarı Kaydır"
            className="hidden medium:flex w-full h-7 flex-shrink-0 items-center justify-center rounded-md border border-gray-200 bg-white hover:bg-gray-100 text-zinc-700 shadow-sm transition-colors"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 15l-6-6-6 6" />
            </svg>
          </button>

          {/* Scrollable Thumbnail List */}
          <div
            ref={thumbListRef}
            className="flex flex-row medium:flex-col gap-2.5 overflow-x-auto medium:overflow-y-auto medium:overflow-x-hidden no-scrollbar w-full flex-1 min-h-0 py-0.5"
          >
            {images.map((image, index) => (
              <button
                key={image.id}
                type="button"
                data-thumb-idx={index}
                onClick={() => scrollTo(index)}
                className={`relative aspect-[3/4] w-20 medium:w-full overflow-hidden flex-shrink-0 border transition-all ${
                  activeIndex === index
                    ? "border-black ring-1 ring-black/20 shadow-sm"
                    : "border-transparent hover:border-gray-300"
                }`}
              >
                {image.url && (
                  image.url.match(/\.(mp4|webm|mov)$/i) ? (
                    <video
                      src={image.url}
                      className="absolute inset-0 w-full h-full object-cover"
                      muted
                      playsInline
                    />
                  ) : (
                    <Image
                      alt={`${productTitle || "Ürün"} - Görsel ${index + 1} | Çizgi Butik`}
                      title={`${productTitle || "Ürün"} - Görsel ${index + 1}`}
                      src={image.url}
                      fill
                      className="object-cover"
                      sizes="80px"
                    />
                  )
                )}
              </button>
            ))}
          </div>

          {/* Desktop Down Arrow */}
          <button
            type="button"
            onClick={handleThumbScrollDown}
            aria-label="Aşağı Kaydır"
            className="hidden medium:flex w-full h-7 flex-shrink-0 items-center justify-center rounded-md border border-gray-200 bg-white hover:bg-gray-100 text-zinc-700 shadow-sm transition-colors"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>
      )}

      {/* Main Image */}
      <div className="relative aspect-[3/4] w-full flex-grow overflow-hidden bg-gray-50 border border-gray-100 group">
        {/* Scrollable Carousel Container */}
        <div
          ref={carouselRef}
          onScroll={handleScroll}
          className="w-full h-full flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory scroll-smooth no-scrollbar"
        >
          {images.map((image, index) => (
            <div
              key={image.id}
              className="relative w-full h-full flex-shrink-0 snap-center"
            >
              {image.url && (
                image.url.match(/\.(mp4|webm|mov)$/i) ? (
                  <video
                    src={image.url}
                    autoPlay={activeIndex === index}
                    loop
                    muted
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                ) : (
                  <Image
                    alt={`${productTitle || "Ürün"} - Kadın Giyim Çizgi Butik Görsel ${index + 1}`}
                    title={`${productTitle || "Ürün"} - Çizgi Butik`}
                    src={image.url}
                    fill
                    priority={index === 0}
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 800px"
                  />
                )
              )}
            </div>
          ))}
        </div>

        {/* Navigation Buttons */}
        {images.length > 1 && (
          <>
            <button
              onClick={handlePrev}
              className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center bg-white/70 hover:bg-white text-black transition-colors rounded-full shadow-sm z-20 opacity-0 group-hover:opacity-100 medium:opacity-100"
              aria-label="Önceki Görsel"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <button
              onClick={handleNext}
              className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center bg-white/70 hover:bg-white text-black transition-colors rounded-full shadow-sm z-20 opacity-0 group-hover:opacity-100 medium:opacity-100"
              aria-label="Sonraki Görsel"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default ImageGallery
