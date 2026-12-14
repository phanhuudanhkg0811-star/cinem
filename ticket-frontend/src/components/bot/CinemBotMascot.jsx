export function CinemBotMascot() {
  return (
    <svg className="bot-mascot" viewBox="0 0 88 80" aria-hidden="true" fill="none">
      <ellipse cx="40" cy="75" rx="28" ry="4" fill="#0b0f19" opacity=".35" />

      <g className="bot-mascot__body">
        <g stroke="#3b241f" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M23 58c-7 0-11 3-11 7 0 3 3 5 6 4l9-5" fill="#dc8542" />
          <path d="M29 67h9v6a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3v-2a4 4 0 0 1 3-4Z" fill="#e79948" />
          <path d="M45 67h9a4 4 0 0 1 4 4v2a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3Z" fill="#e79948" />
          <rect x="21" y="49" width="41" height="23" rx="10" fill="#edac58" />
          <path d="M35 64h4m5 0h4" stroke="#714027" strokeLinecap="round" />

          <path d="M41 17v-7" strokeLinecap="round" />
          <circle cx="41" cy="7" r="4" fill="#ffc465" />
          <rect x="6" y="28" width="12" height="19" rx="6" fill="#e48c45" />
          <rect x="64" y="28" width="12" height="19" rx="6" fill="#e48c45" />
          <rect x="12" y="16" width="58" height="44" rx="18" fill="#ffdb8d" />
          <rect x="18" y="23" width="46" height="30" rx="12" fill="#233049" />
        </g>

        <path d="M25 30a8 8 0 0 1 6-3h17" stroke="#52617b" strokeWidth="1.5" strokeLinecap="round" />
        <path
          className="bot-mascot__eyes"
          d="M27 37q3-6 6 0m16 0q3-6 6 0"
          stroke="#fff2c6"
          strokeWidth="2.7"
          strokeLinecap="round"
        />
        <path
          className="bot-mascot__smile"
          d="M36 42q5 2 10 0c-1 7-9 7-10 0Z"
          fill="#fff2c6"
        />
        <path d="M25 42h3m26 0h3" stroke="#f29a81" strokeWidth="2" strokeLinecap="round" />

        <g className="bot-mascot__hand" stroke="#3b241f" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M59 59c6-1 9-5 11-11l1-6 7 2-1 7c-1 8-7 14-15 16Z" fill="#da8744" />
          <path
            d="M69 44c-2-2-4-5-4-7a2 2 0 0 1 4-1l2 3-1-8a2 2 0 0 1 4-1l1 6 1-8a2 2 0 0 1 4 1l-1 8 2-4a2 2 0 0 1 4 2l-3 8a7 7 0 0 1-13 1Z"
            fill="#ffdb8d"
          />
        </g>
      </g>
    </svg>
  )
}
