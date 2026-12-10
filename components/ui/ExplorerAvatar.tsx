export function ExplorerAvatar({ size = 48 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Lingkaran langit tropis */}
      <circle cx="32" cy="32" r="30" fill="#E1F3FF" stroke="#42B883" strokeWidth="3" />
      {/* Pulau kecil di latar */}
      <path d="M12 46c5-7 13-11 20-11s15 4 20 11c-6 4-13 6-20 6s-14-2-20-6Z" fill="#8ED081" />
      {/* Wajah penjelajah orisinal */}
      <circle cx="32" cy="34" r="11" fill="#FDE0C2" stroke="#285943" strokeWidth="2.2" />
      {/* Topi penjelajah tropis */}
      <path d="M16 27c4-2 28-2 32 0-2 3-30 3-32 0Z" fill="#FFCF56" stroke="#285943" strokeWidth="2.2" />
      <path
        d="M22 25c0-6 4.5-10 10-10s10 4 10 10H22Z"
        fill="#42B883"
        stroke="#285943"
        strokeWidth="2.2"
      />
      {/* Mata ramah */}
      <circle cx="28" cy="34" r="1.6" fill="#285943" />
      <circle cx="36" cy="34" r="1.6" fill="#285943" />
      {/* Senyum */}
      <path d="M29 38.5c1.8 1.6 4.2 1.6 6 0" stroke="#285943" strokeWidth="2" strokeLinecap="round" />
      {/* Lencana daun kecil di topi */}
      <circle cx="32" cy="20" r="3" fill="#FFCF56" stroke="#285943" strokeWidth="1.6" />
    </svg>
  );
}
