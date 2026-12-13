import { Rabbit } from './rabbit'

// A 216 × 80 pixel drawing of the same desk, with a different program on the tube.
const programs = {
  writing: 'M1 2h3v2h2v2h2v3H6v2H4v2H1v-2h2V9h2V6H3V4H1zM9 11h7v2H9z',
  learning: 'M6 0h4v4H9v3h5v5h2v4h-5v-4h1V9H4v3h1v4H0v-4h2V7h5V4H6z',
  works: 'M0 1h16v14H0zM5 4v8l7-4z',
  reading: 'M0 2h6v1h1v10H6v-1H0zM9 3h1V2h6v10h-6v1H9zM7 13h2v2H7z',
  about: 'M5 1h6v6H5zM4 9h8v1h2v2h1v3H1v-3h1v-2h2z',
  tags: 'M4 1h2v3h4V1h2v3h3v2h-3v4h3v2h-3v3h-2v-3H6v3H4v-3H1v-2h3V6H1V4h3zM6 6v4h4V6z',
  guestbook: 'M0 2h16v12H0zM2 4l6 5 6-5h-2L8 7 4 4z',
}

export function DeskPrint({ room }: { room: keyof typeof programs }) {
  return (
    <svg className="desk-print" viewBox="0 0 216 80" shapeRendering="crispEdges" aria-hidden="true">
      <defs>
        <pattern id="pixels" width="2" height="2" patternUnits="userSpaceOnUse">
          <path fill="currentColor" d="M0 0h1v1H0zM1 1h1v1H1z" />
        </pattern>
        <pattern id="windows" width="13" height="13" patternUnits="userSpaceOnUse">
          <path
            fill="currentColor"
            opacity=".55"
            d="M0 2h2v1H0zM4 6h2v1H4zM0 9h2v2H0zM9 6h2v1H9z"
          />
          <path fill="var(--site-amber)" d="M9 2h1v1H9z" />
        </pattern>
        <pattern id="keys" width="4" height="3" patternUnits="userSpaceOnUse">
          <path fill="currentColor" d="M0 0h3v2H0z" />
        </pattern>
        <radialGradient id="lamp-light">
          <stop stopColor="var(--site-amber)" stopOpacity=".42" />
          <stop offset="1" stopColor="var(--site-amber)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="monitor-light">
          <stop stopColor="currentColor" stopOpacity=".34" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
        <path
          id="skyline"
          d="M1 63V49h7V36h9v9h3V25h2v-7h1v7h5v20h11V31h9v5h9V20h10v24h4V33h7v15h61V36h6V24h1v12h2v15h8V30h6v-7h2v7h2v16h7V18h4v-7h1v7h3v4h4v20h4V30h9v11h7v9h10v13z"
        />
      </defs>
      <g fill="currentColor">
        <use href="#skyline" opacity=".08" />
        <use href="#skyline" fill="url(#windows)" opacity=".4" />
        <path
          opacity=".34"
          d="M19 10h1v1h-1zM7 30h2v1H7zM65 8h1v2h-1zM80 21h2v1h-2zM115 4h2v1h-2zM142 11h2v1h-2zM195 13h1v2h-1zM209 28h1v1h-1zM166 9h1v1h-1z"
        />
        <path d="M74 9h1v2h2v1h-2v2h-1v-2h-2v-1h2zM154 15h1v2h2v1h-2v2h-1v-2h-2v-1h2zM192 24h1v1h-1zM28 34h1v1h-1z" />
        <path opacity=".36" d="M0 65h216v1H0zM8 72h195v1H8zM41 77h110v1H41z" />
        <path
          d="M15 64h176v1H15zM28 68h28v1H28zM64 70h15v1H64zM159 69h31v1h-31zM52 74h21v1H52z"
          opacity=".6"
        />
      </g>
      {/* Hinged desk lamp, books and coffee */}
      <g fill="var(--site-amber)">
        <ellipse cx="54" cy="34" rx="33" ry="33" fill="url(#lamp-light)" />
        <path d="M20 64v-2h4v-2h6V43h-2v-6h2V20h2v-2h4v-2h4v-2h5v-2h4v2h-3v2h-5v2h-4v2h-4v17h2v6h-2v17h6v2h3v2z" />
        <path d="M46 15V9h6v4h4v2h4v3h3v3h2v3h-4v2H47v-2h-8v-4h2v-3h3v-2z" />
        <path
          fill="var(--site-bg)"
          d="M48 11h2v4h5v2h4v2h2v2H43v-2h2v-2h3zM30 39h3v2h-3zM24 62h13v1H24z"
        />
        <path d="M43 23h19l13 38H36z" opacity=".095" />
        <path fill="url(#pixels)" d="M41 23h19l11 36H37z" opacity=".2" />
        <path d="M45 63v-5h3v-6h-2v-5h21v6h-3v4h4v6z" fill="var(--site-bg)" />
        <path d="M46 47h21v5H46zM49 53h16v4H49zM45 58h22v5H45z" />
        <path fill="var(--site-bg)" d="M48 49h16v2H48zM52 54h12v2H52zM46 59h17v2H46z" />
      </g>
      <g fill="var(--site-copy)">
        <path d="M69 51h12v2h4v7h-4v3H70v-2h-1z" />
        <path fill="var(--site-bg)" d="M70 52h10v2H70zM71 55h8v7h-8zM81 55h2v3h-2z" />
        <path
          className="steam"
          opacity=".72"
          d="M72 48v-4h2v-4h-1v-2h2v5h-2v5zM77 49v-3h1v-4h1v5h-1v2z"
        />
      </g>
      {/* Bevel, vents, power light and the keys */}
      <g fill="currentColor">
        <ellipse cx="117" cy="39" rx="47" ry="38" fill="url(#monitor-light)" />
        <path fill="var(--site-bg)" d="M86 62V26h1V16h2v-2h3v-2h45v1h3v2h5v4h3v31h-4v3h5v10H86z" />
        <path d="M87 50V17h2v-3h3v-1h45v1h3v3h2v33h-2v2H89v-2zM85 53h63v11H85z" />
        <path fill="var(--site-bg)" d="M89 49V18h2v-2h46v2h2v31zM87 55h59v7H87z" />
        <path
          fill="url(#pixels)"
          opacity=".5"
          d="M89 18h4v30h44v2H89zM142 17h3v3h2v30h-5zM87 55h12v7H87z"
        />
        <path d="M94 21h2v-2h37v2h2v22h-2v2H96v-2h-2z" opacity=".6" />
        <path fill="var(--site-bg)" d="M95 22h2v-2h35v2h2v20h-2v2H97v-2h-2z" />
        <ellipse cx="115" cy="32" rx="21" ry="13" fill="url(#monitor-light)" />
        <path d={programs[room]} transform="translate(107 24)" fillRule="evenodd" />
        <path d="M95 46h10v1H95zM123 46h3v1h-3zM128 46h3v1h-3zM101 57h5v3h-5zM120 57h20v2h-20zM121 60h11v1h-11z" />
        <path fill="var(--site-amber)" d="M134 46h2v2h-2zM142 57h2v2h-2z" />
        <path d="M89 65h50v2h2v3h2v4h-1v1H82v-3h2v-3h2v-2h3z" />
        <path fill="var(--site-bg)" d="M90 66h48v2h2v3h1v2H85v-2h2v-3h3z" />
        <path fill="url(#keys)" d="M90 66h47v2h3v4H86v-2h2v-2h2z" />
        <path d="M100 71h23v1h-23zM148 69h2v-2h5v2h2v3h-9z" />
        <path fill="none" stroke="currentColor" d="M153 68v-2h9v-3h12v-4h-3" />
      </g>
      {/* Cassette deck and the white rabbit */}
      <path fill="var(--site-bg)" d="M151 50h34v14h-34z" />
      <path
        stroke="currentColor"
        fill="none"
        d="M151 50h34v14h-34zM154 53h15v7h-15zM172 53h10v7h-10z"
      />
      <path fill="var(--site-amber)" d="M155 54h13v3h-13zM174 55h2v3h-2zM178 55h2v3h-2z" />
      <path fill="var(--site-bg)" d="M159 54h1v2h-1zM164 55h1v2h-1z" />
      <g transform="translate(178 26) scale(-1 1)" fill="var(--site-title)">
        <Rabbit />
      </g>
    </svg>
  )
}
