import React, { useRef, useState, useEffect } from 'react'
import { Container } from 'react-bootstrap'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination, Autoplay } from 'swiper/modules'
import { useNavigate } from 'react-router-dom'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react'
import { getContent } from '../../utils/contentService'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

const FALLBACK_BANNERS = [
    { id: 1, image: '/images/banner_telemedicine_1786196938449.jpg', alt: 'Telemedicine & Doctor Booking Banner', link: '/doctors' },
    { id: 2, image: '/images/banner_emergency_1786196953227.jpg', alt: 'Emergency Ambulance & Hospitals Banner', link: '/hospitals' },
    { id: 3, image: '/images/banner_checkup_1786196968047.jpg', alt: 'Full Body Health Checkup & Lab Test Banner', link: '/services' },
    { id: 4, image: '/images/banner_mother_child_1786196984755.jpg', alt: 'Mother and Child Care Package Banner', link: '/services' },
    { id: 5, image: '/images/banner_ai_health_1786197001799.jpg', alt: 'AI Health Assistant Banner', link: '/contact' },
    { id: 6, image: '/images/banner_health_card_1786197020544.jpg', alt: 'Digital Health Card VIP Membership Banner', link: '/services' },
    { id: 7, image: '/images/promotion/doctor.png', alt: 'Specialist Consultation Banner', link: '/doctors' },
    { id: 8, image: '/images/promotion/hospital.png', alt: 'Hospital Directory & ICU Banner', link: '/hospitals' }
]

export default function ImageBannerSlider() {
  const navigate = useNavigate()
  const prevRef = useRef(null)
  const nextRef = useRef(null)

  const [cms, setCms] = useState(getContent())
  useEffect(() => {
    const update = () => setCms(getContent())
    window.addEventListener('cms-updated', update)
    return () => window.removeEventListener('cms-updated', update)
  }, [])

  const banners = (cms.banners?.items && cms.banners.items.length > 0)
    ? cms.banners.items
    : FALLBACK_BANNERS


  return (
    <section className="image-banner-slider-section" style={{ padding: '24px 0 10px', background: '#FFFFFF', position: 'relative', overflow: 'hidden' }}>
      {/* Soft viewport-edge mist overlays (positioned on full-width section, never cutting across peeking cards) */}
      <div className="image-banner-edge-left" aria-hidden="true" />
      <div className="image-banner-edge-right" aria-hidden="true" />

      <Container fluid className="px-2 px-md-4" style={{ maxWidth: 'var(--site-max-width, 1380px)', margin: '0 auto' }}>
        
        <div className="image-banner-wrapper" style={{ position: 'relative' }}>

          <button
            ref={prevRef}
            className="image-banner-prev-btn"
            aria-label="Previous Slide"
          >
            <IconChevronLeft size={20} stroke={2.5} />
          </button>

          <button
            ref={nextRef}
            className="image-banner-next-btn"
            aria-label="Next Slide"
          >
            <IconChevronRight size={20} stroke={2.5} />
          </button>

          <Swiper
            modules={[Navigation, Pagination, Autoplay]}
            centeredSlides={true}
            loop={banners.length > 2}
            speed={1100}
            grabCursor={true}
            watchSlidesProgress={true}
            autoplay={{
              delay: 3600,
              disableOnInteraction: false,
              pauseOnMouseEnter: true
            }}
            navigation={{
              prevEl: prevRef.current,
              nextEl: nextRef.current,
            }}
            pagination={false}
            onBeforeInit={(swiper) => {
              swiper.params.navigation.prevEl = prevRef.current
              swiper.params.navigation.nextEl = nextRef.current
            }}
            spaceBetween={8}
            slidesPerView={1.16}
            breakpoints={{
              576: { slidesPerView: 1.18, spaceBetween: 12 },
              768: { slidesPerView: 1.22, spaceBetween: 16 },
              992: { slidesPerView: 1.24, spaceBetween: 20 },
              1200: { slidesPerView: 1.26, spaceBetween: 22 },
            }}
            className="image-banner-swiper"
          >
            {banners.map((item) => (
              <SwiperSlide key={item.id}>
                <div
                  onClick={() => navigate(item.link)}
                  className="image-slide-card"
                  style={{
                    borderRadius: 16,
                    position: 'relative',
                    overflow: 'hidden',
                    cursor: 'pointer',
                    border: '1px solid #E2E8F0',
                    aspectRatio: '16 / 6.5',
                    minHeight: 220,
                    background: '#F8FAFC',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.alt}
                    className="image-slide-img"
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                      borderRadius: 15
                    }}
                  />
                  <div className="image-slide-veil" aria-hidden="true" />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>

        </div>
      </Container>

      <style>{`
        .image-banner-swiper {
          padding: 12px 0 !important;
          overflow: visible !important;
        }

        .image-banner-swiper .swiper-wrapper {
          align-items: center;
          transition-timing-function: cubic-bezier(0.25, 0.85, 0.25, 1) !important;
        }

        /* Subtle off-white edge fade without hiding peeking blurred banners */
        .image-banner-edge-left,
        .image-banner-edge-right {
          position: absolute;
          top: 0;
          bottom: 0;
          width: 28px;
          z-index: 12;
          pointer-events: none;
        }
        .image-banner-edge-left {
          left: 0;
          background: linear-gradient(to right, rgba(255, 255, 255, 0.85) 0%, transparent 100%);
        }
        .image-banner-edge-right {
          right: 0;
          background: linear-gradient(to left, rgba(255, 255, 255, 0.85) 0%, transparent 100%);
        }

        /* Default state (side/peeking slides): soft off-white frosted blur + recessed depth */
        .image-banner-swiper .swiper-slide .image-slide-card {
          border-radius: 16px !important;
          transform: scale(0.91);
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
          border-color: rgba(226, 232, 240, 0.65) !important;
          will-change: transform;
          transition:
            transform 1.05s cubic-bezier(0.25, 0.85, 0.25, 1),
            box-shadow 1.05s cubic-bezier(0.25, 0.85, 0.25, 1),
            border-color 0.9s ease !important;
        }

        .image-banner-swiper .swiper-slide .image-slide-img {
          border-radius: 15px !important;
          filter: blur(1.8px) brightness(1.03) saturate(0.88);
          will-change: filter, transform;
          transition:
            filter 1.05s cubic-bezier(0.25, 0.85, 0.25, 1),
            transform 0.55s cubic-bezier(0.22, 1, 0.36, 1) !important;
        }

        /* Clean single off-white soft veil (no double backdrop-filter blur) */
        .image-banner-swiper .swiper-slide .image-slide-veil {
          position: absolute;
          inset: 0;
          border-radius: inherit;
          pointer-events: none;
          z-index: 2;
          opacity: 1;
          background: rgba(248, 250, 252, 0.36);
          will-change: opacity;
          transition: opacity 1.05s cubic-bezier(0.25, 0.85, 0.25, 1);
        }

        /* Active center slide: glides smoothly out of off-white blur into crisp sharp focus */
        .image-banner-swiper .swiper-slide-active .image-slide-card,
        .image-banner-swiper .swiper-slide-duplicate-active .image-slide-card {
          transform: scale(1);
          box-shadow: 0 12px 28px rgba(15, 23, 42, 0.11), 0 2px 6px rgba(15, 23, 42, 0.05);
          border-color: rgba(226, 232, 240, 0.95) !important;
        }

        .image-banner-swiper .swiper-slide-active .image-slide-img,
        .image-banner-swiper .swiper-slide-duplicate-active .image-slide-img {
          filter: blur(0px) brightness(1) saturate(1);
        }

        .image-banner-swiper .swiper-slide-active .image-slide-veil,
        .image-banner-swiper .swiper-slide-duplicate-active .image-slide-veil {
          opacity: 0;
        }

        .image-banner-swiper .swiper-slide-active .image-slide-card:hover .image-slide-img {
          transform: scale(1.015);
        }

        .image-banner-swiper .swiper-slide-active .image-slide-card:active {
          transform: scale(0.982);
          transition-duration: 0.14s !important;
        }

        /* Desktop: hide pagination dots, use navigation arrow buttons */
        .image-banner-swiper .swiper-pagination {
          display: none;
        }

        /* Floating Prev / Next Navigation Buttons (< & >) exactly centered in the image gap line */
        .image-banner-prev-btn,
        .image-banner-next-btn {
          position: absolute;
          top: 50%;
          width: 38px;
          height: 38px;
          border-radius: 8px !important;
          background: #FFFFFF;
          color: #1E293B;
          border: 1px solid #E2E8F0;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.12);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          z-index: 25;
          transition: all 0.2s ease;
        }

        /* Desktop: 1200px+ (slidesPerView: 1.26 -> seam line at ~10.3%) */
        .image-banner-prev-btn {
          left: 10.3%;
          transform: translate(-50%, -50%);
        }

        .image-banner-next-btn {
          right: 10.3%;
          transform: translate(50%, -50%);
        }

        .image-banner-prev-btn:hover,
        .image-banner-next-btn:hover {
          background: #00B875;
          color: #FFFFFF;
          border-color: #00B875;
          box-shadow: 0 6px 18px rgba(0, 184, 117, 0.35);
        }

        /* 992px - 1199px (slidesPerView: 1.24 -> seam line at ~9.7%) */
        @media (max-width: 1199px) and (min-width: 992px) {
          .image-banner-prev-btn { left: 9.7%; }
          .image-banner-next-btn { right: 9.7%; }
        }

        /* 768px - 991px (slidesPerView: 1.22 -> seam line at ~9.0%) */
        @media (max-width: 991px) and (min-width: 768px) {
          .image-banner-prev-btn { left: 9.0%; }
          .image-banner-next-btn { right: 9.0%; }
          .image-slide-card { aspect-ratio: 16 / 8 !important; min-height: 180px !important; }
        }

        /* 576px - 767px (slidesPerView: 1.18 -> clean tablet/large-phone ratio) */
        @media (max-width: 767px) and (min-width: 576px) {
          .image-banner-swiper .swiper-slide .image-slide-card { aspect-ratio: 16 / 7.8 !important; min-height: auto !important; }
        }

        /* Mobile View: Clean App-Style Peeking Slider (No Indicator Dots / Arrows) */
        @media (max-width: 767px) {
          .image-banner-slider-section {
            padding: 8px 0 8px !important;
          }
          .image-banner-slider-section .container-fluid {
            padding-left: 0 !important;
            padding-right: 0 !important;
          }
          .image-banner-edge-left,
          .image-banner-edge-right {
            width: 10px;
          }
          .image-banner-prev-btn,
          .image-banner-next-btn,
          .image-banner-swiper .swiper-pagination {
            display: none !important;
          }
          .image-banner-swiper {
            padding: 6px 0 10px !important;
          }
          .image-banner-swiper .swiper-slide .image-slide-card {
            border-radius: 14px !important;
            aspect-ratio: 16 / 8 !important;
            min-height: auto !important;
          }
          .image-banner-swiper .swiper-slide-active .image-slide-card,
          .image-banner-swiper .swiper-slide-duplicate-active .image-slide-card {
            box-shadow: 0 8px 20px rgba(15, 23, 42, 0.11), 0 2px 5px rgba(15, 23, 42, 0.05) !important;
          }
          .image-banner-swiper .swiper-slide .image-slide-img {
            border-radius: 13px !important;
          }
        }

        @media (max-width: 991px) and (min-width: 768px) {
          .image-banner-slider-section { padding: 10px 0 10px !important; }
        }
      `}</style>
    </section>
  )
}
