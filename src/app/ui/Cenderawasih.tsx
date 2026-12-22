import s from "./flight.module.css";

// One server-rendered ornament for both the initial document and soft navigation.
export default function Cenderawasih() {
  return <div aria-hidden="true" className={s.badge} data-bird="">
    <svg viewBox="-8 -8 216 132" width="160" height="98" fill="none">
      <g className={s.twig}>
        <path d="M195 96Q165 78 137 85T79 92M161 84Q177 82 181 69" stroke="#c99358" strokeWidth="3.2" strokeLinecap="round"/>
        <path fill="#78c89f" d="M176 80Q174 65 191 61Q189 75 176 80M165 85Q181 76 194 85Q181 91 165 85M99 92Q88 81 75 84Q85 95 99 92"/>
      </g>
      <g className={s.glide}>
        <g className={s.bob}>
          <g className={s.far}>
            <path fill="#a34230" d="M136 58Q145 31 104 10L109 20L95 15L105 29L94 25Q107 47 136 58"/>
          </g>
          <g className={s.feet} stroke="#efb064" strokeWidth="2.7" strokeLinecap="round">
            <path d="M127 69L124 81L120 87L129 86M136 69L135 79L132 85L141 84"/>
          </g>
          <g className={s.tail}>
            <path stroke="#f7d890" strokeWidth="1.3" d="M116 62C72 44 38 106 10 68M113 65C70 58 56 110 22 86"/>
            <path fill="#e9802e" d="M121 58C79 42 69 91 20 78C60 103 99 72 121 58"/>
            <path fill="#ffbe39" d="M120 59C75 30 60 89 14 61C49 103 91 58 120 59"/>
            <path fill="#fff2ad" d="M115 58C70 36 60 79 26 65C56 89 88 48 115 58"/>
            <path fill="#fbd461" d="M124 62C91 62 77 106 38 90C84 117 109 75 124 62"/>
            <path d="M116 59Q88 72 74 82M107 57Q85 56 62 68" stroke="#fff0aa" strokeWidth="2"/>
          </g>
          <path fill="#913b2d" d="M87 64Q108 61 119 48L142 42Q154 65 139 74Q126 83 107 67L90 71Z"/>
          <path fill="#fff0aa" d="M117 51Q127 43 133 33C142 20 160 26 160 40L145 52Z"/>
          <path fill="#82c6da" d="M156 37Q171 38 181 46L155 43Z"/>
          <path fill="#12302e" d="M134 46Q141 32 152 33L160 39Q158 51 145 58Z"/>
          <path fill="#27b58d" d="M128 49Q143 57 157 45Q156 60 142 65Q134 61 128 49"/>
          <path fill="#94e7b7" d="M140 58Q150 57 155 52Q151 60 143 61Z"/>
          <circle cx="150" cy="38" r="3.7" fill="#ffc760"/><circle cx="150.6" cy="38" r="2.5" fill="#101a24"/>
          <circle cx="151.4" cy="37" r=".9" fill="white"/>
          <g className={s.wing}>
            <path fill="#672439" d="M133 54C119 37 100 36 69 31Q75 40 89 44L74 42Q82 51 96 53L83 52Q96 65 113 63Q130 65 133 54"/>
            <path fill="#c65339" d="M132 54Q121 33 80 35Q97 47 112 52L95 51Q110 63 132 54"/>
            <path fill="#f49049" d="M132 53Q123 38 99 39Q113 49 132 53"/>
          </g>
        </g>
      </g>
    </svg>
  </div>;
}
