import starLogoSvg from '../assets/star-logo.svg?raw'

export function EditorialTitle() {
  return (
    <h1 aria-label="Art Inventory" className="editorial-title">
      <span className="title-first-line">
        <span>Art</span>
        <span
          aria-hidden="true"
          className="star-logo"
          dangerouslySetInnerHTML={{ __html: starLogoSvg }}
        />
      </span>
      <span className="title-second-line">Inventory</span>
    </h1>
  )
}
