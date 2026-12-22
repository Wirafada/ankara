import s from "./flight.module.css";

// The pierced ornament, eye and spaces between feathers show the actual page.
export default function Cenderawasih() {
  return <div aria-hidden="true" className={s.badge} data-bird="">
    <svg viewBox="0 0 300 212" width="300" height="212" fill="currentColor" fillRule="evenodd">
      <defs>
        <clipPath id="ankara-plumes">
          <path d="M0 0H300V212H128V130L154 113V98L114 74H0Z"/>
        </clipPath>
      </defs>
      <g className={s.twig}>
        <path d="M49 153Q91 139 144 148Q140 151 134 150Q95 144 49 153"/>
        <path d="M76 148Q48 150 36 134Q57 131 76 148M81 148Q65 167 43 160Q54 149 81 148"/>
      </g>
      <g className={s.glide}>
        <g className={s.bob}>
          <g clipPath="url(#ankara-plumes)"><g className={s.tail}>
            <path fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"
              d="M142 108C185 120 226 145 257 131C284 119 291 152 276 150C264 148 275 139 282 151C292 169 275 171 273 164C271 155 288 164 284 176C280 189 265 177 274 176C286 174 289 194 277 192"/>
            <path d="M142 109C190 124 238 159 273 145C241 165 190 130 142 115ZM141 116C186 133 236 173 274 161C237 179 182 138 141 122ZM136 121C184 146 232 186 272 177C229 191 183 152 135 126ZM135 127Q226 193 276 191Q224 199 132 131Z"/>
            <path d="M201 174Q237 199 258 196Q270 192 278 201Q258 192 253 200Q246 196 237 195Q221 191 201 174"/>
          </g>
          </g>
          <g className={s.feet} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <path d="M105 120L108 136L97 145Q91 141 89 149M97 145Q101 142 103 149M124 123L127 138L115 146Q110 142 108 149M115 146Q121 144 122 150"/>
          </g>
          <g clipPath="url(#ankara-plumes)"><g className={s.wing}>
            <path d="M84 87C124 59 167 18 248 15C195 33 154 54 119 90ZM131 68Q165 37 214 23Q169 32 131 68"/>
            <path d="M104 92Q178 38 250 55Q190 57 136 99ZM151 73Q178 59 212 55Q181 55 151 73"/>
            <path d="M130 94Q175 71 213 76Q177 80 151 105Z"/>
          </g>
          </g>
          <path d="M18 105C14 96 36 76 63 78Q79 63 107 77C131 81 159 92 168 115Q159 113 152 116Q157 120 164 121C140 139 100 135 79 114Q64 97 55 94Q34 92 22 100C27 97 30 105 24 108Q19 109 18 105Z
            M22 98Q35 86 58 86L62 82Q37 83 22 98Z
            M64 87Q72 77 85 84Q78 92 64 87Z
            M69 79Q80 70 90 83Q81 75 69 79Z
            M89 90C98 77 119 83 113 95C110 102 99 98 103 92Q105 97 109 94C114 86 98 82 89 90Z
            M90 97C77 87 97 83 97 95Q91 89 90 97Z
            M126 113C110 127 94 104 109 100C122 96 126 111 116 112C109 113 106 104 114 104C108 110 119 111 118 106C115 96 100 108 112 115Q119 119 126 113Z
            M132 114Q125 99 115 97Q133 94 141 106C143 114 133 114 134 107Q138 111 138 107Q133 100 125 100Q131 104 132 114Z
            M149 114Q143 101 135 96Q153 100 149 114Z
            M82 106a2 2 0 1 0 4 0a2 2 0 1 0-4 0M89 113a2 2 0 1 0 4 0a2 2 0 1 0-4 0M98 118a2 2 0 1 0 4 0a2 2 0 1 0-4 0M108 122a2 2 0 1 0 4 0a2 2 0 1 0-4 0M119 124a2 2 0 1 0 4 0a2 2 0 1 0-4 0M130 123a2 2 0 1 0 4 0a2 2 0 1 0-4 0M141 120a2 2 0 1 0 4 0a2 2 0 1 0-4 0"/>
          <circle cx="74" cy="85" r="2.5"/>
          <path d="M72 76C51 58 48 51 58 37Q56 55 79 54C105 52 98 32 88 39C81 44 92 50 91 42C101 52 77 56 79 42C81 25 112 33 99 54Q117 40 111 31Q128 48 97 62C109 58 114 64 110 71Q104 62 94 74L81 75C74 64 70 58 61 55Q63 64 72 76ZM81 63Q85 71 96 61Q89 65 81 63"/>
        </g>
      </g>
    </svg>
  </div>;
}
