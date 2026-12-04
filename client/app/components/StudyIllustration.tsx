import { BookOpenCheck, Sparkles } from "lucide-react";
import { cn } from "~/lib/utils";
import "./study-illustration.css";

type StudyIllustrationProps = {
  className?: string;
};

export function StudyIllustration({ className }: StudyIllustrationProps) {
  return (
    <div className={cn("study-illustration", className)}>
      <div className="study-illustration-chip study-illustration-chip--level">
        <Sparkles size={16} aria-hidden="true" />
        O-Level + A-Level
      </div>

      <svg
        className="study-illustration-scene"
        viewBox="0 0 640 540"
        role="img"
        aria-label="A student studying mathematics at a desk with books and a practice question"
      >
        <path
          d="M92 138C92 76 162 44 247 53c66-30 170-9 204 48 88 8 137 73 123 143-7 37-30 59-42 91 19 70-32 147-113 153-71 37-158 12-204-19-82 21-165-23-176-92-51-53-18-124 18-158-11-29-12-55-1-81Z"
          fill="#F9D96D"
        />
        <circle cx="473" cy="158" r="95" fill="#BDEFE1" />
        <circle cx="133" cy="258" r="40" fill="#F8A18A" />
        <path
          d="M106 113c12-20 33-28 55-26m390 154 12 13m0-13-12 13M465 80h9m-4-4v9"
          fill="none"
          stroke="#315DD8"
          strokeLinecap="round"
          strokeWidth="5"
        />

        <g transform="rotate(-7 157 184)">
          <rect x="76" y="137" width="151" height="96" rx="18" fill="#FFFFFF" />
          <text
            x="96"
            y="169"
            fill="#586783"
            fontFamily="Nunito Sans, sans-serif"
            fontSize="13"
            fontWeight="700"
          >
            Quick revision
          </text>
          <text
            x="96"
            y="207"
            fill="#315DD8"
            fontFamily="Fredoka, sans-serif"
            fontSize="27"
            fontWeight="600"
          >
            y = mx + c
          </text>
        </g>

        <path
          d="M237 211c-8 39-2 105 3 154h184l-5-140c-3-44-35-66-87-67-49-2-83 17-95 53Z"
          fill="#7067D8"
        />
        <path
          d="M294 225c-25 21-50 47-68 82l28 22c28-27 53-51 76-61"
          fill="#945E3D"
        />
        <path
          d="M393 222c26 17 45 45 58 76l-29 17c-18-21-38-37-64-47"
          fill="#945E3D"
        />
        <path
          d="M286 148c0-39 25-66 63-66 39 0 65 28 65 69v19h-128v-22Z"
          fill="#21344A"
        />
        <ellipse cx="350" cy="155" rx="48" ry="54" fill="#A96D49" />
        <path
          d="M302 145c2-48 24-71 60-68 32 2 52 24 54 62-18-4-34-18-45-36-16 20-40 34-69 42Z"
          fill="#21344A"
        />
        <path
          d="M331 158h1m36 0h1m-21 7 3 8m-14 12c8 7 19 7 28-1"
          fill="none"
          stroke="#2B2630"
          strokeLinecap="round"
          strokeWidth="4"
        />
        <path
          d="M281 219c15 24 36 36 67 36 32 0 53-12 69-37l16 111H264l17-110Z"
          fill="#159B8A"
        />
        <path
          d="M283 303c-16 12-30 29-43 48m142-43c19 7 34 21 47 39"
          fill="none"
          stroke="#A96D49"
          strokeLinecap="round"
          strokeWidth="17"
        />

        <path d="M98 356h143v23H98z" fill="#F48166" />
        <path d="M107 330h130v24H107z" fill="#FFFFFF" />
        <path d="M115 306h120v21H115z" fill="#315DD8" />
        <path d="M119 313h96m-87 25h99m-102 25h105" stroke="#DCE5F5" strokeWidth="3" />

        <path d="M77 391h489l-22 48H101l-24-48Z" fill="#E9865D" />
        <path d="M116 437v57m399-57v57" stroke="#B7654F" strokeLinecap="round" strokeWidth="14" />
        <path d="M284 331h158v92H284z" fill="#253C9D" transform="rotate(-5 284 331)" />
        <path d="M294 338h139v71H294z" fill="#B7D9F5" transform="rotate(-5 294 338)" />
        <path d="m329 371 24-18 25 25" fill="none" stroke="#7067D8" strokeLinecap="round" strokeWidth="7" />
        <path d="M360 403h42" stroke="#159B8A" strokeLinecap="round" strokeWidth="6" />
        <path d="M268 426h190l-17 13H283l-15-13Z" fill="#253C9D" />

        <g transform="rotate(5 498 342)">
          <rect x="461" y="297" width="100" height="91" rx="13" fill="#FFFFFF" />
          <circle cx="483" cy="320" r="9" fill="#F48166" />
          <path d="m479 320 3 3 6-7" fill="none" stroke="#FFFFFF" strokeLinecap="round" strokeWidth="2" />
          <path d="M500 318h41m-58 20h58m-58 13h48m-48 13h52" stroke="#BAC8DB" strokeLinecap="round" strokeWidth="4" />
        </g>
      </svg>

      <div className="study-illustration-chip study-illustration-chip--practice">
        <BookOpenCheck size={17} aria-hidden="true" />
        Practice that builds confidence
      </div>
    </div>
  );
}
