// Fixed geometry keeps the illustration identical on the server and client.
function ridge(points: number[], seed: number) {
  return (
    "M0 180 " +
    points
      .slice(1)
      .flatMap((end, i) => {
        const start = points[i];
        return Array.from({ length: 25 }, (_, j) => {
          const noise =
            Math.sin((i * 25 + j) * seed) * 2 + Math.sin(j * 0.7) * 1.7;
          return (
            "L" +
            (i * 50 + j * 2) +
            " " +
            (start + ((end - start) * j) / 25 + noise).toFixed(1)
          );
        });
      })
      .join(" ") +
    " L600 180Z"
  );
}
export function Landscape() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 600 180"
      preserveAspectRatio="none"
      className="absolute right-0 bottom-0 h-auto w-3/5 max-w-140 text-ink max-sm:w-full max-sm:max-w-68"
    >
      <defs>
        <linearGradient id="mist">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".47" stopColor="white" />
        </linearGradient>
        <mask id="valley">
          <rect width="600" height="180" fill="url(#mist)" />
        </mask>
        <path
          id="fir"
          d="M0 0L-2 10 -1 9 -5 17 -2 16 -7 24 -4 23 -9 32 -5 30 -11 39 -2 37 -1 44 1 44 2 37 11 39 5 30 9 32 4 23 7 24 2 16 5 17 1 9 2 10Z"
        />
      </defs>
      <g mask="url(#valley)" fill="currentColor">
        <circle cx="398" cy="74" r="42" fill="var(--sun)" opacity=".92" />
        <path
          opacity=".13"
          d={ridge(
            [142, 124, 135, 110, 98, 112, 79, 94, 104, 84, 65, 82, 54],
            3,
          )}
        />
        <path
          opacity=".22"
          d={ridge(
            [174, 160, 153, 134, 114, 96, 109, 125, 115, 96, 86, 101, 90],
            2,
          )}
        />
        <path
          opacity=".36"
          d={ridge(
            [178, 171, 155, 138, 134, 121, 137, 141, 124, 119, 107, 88, 75],
            1,
          )}
        />
        <path
          opacity=".55"
          d={ridge(
            [180, 180, 177, 157, 149, 139, 149, 155, 147, 130, 126, 109, 93],
            5,
          )}
        />
        {Array.from({ length: 105 }, (_, i) => {
          const x = 180 + i * 4.1;
          const h = Number(
            ((0.18 + Math.cos(i * 17) ** 4 * 0.72) * (i / 85 + 0.2)).toFixed(3),
          );
          return (
            <use
              key={i}
              href="#fir"
              opacity=".72"
              transform={`translate(${x} ${168 - Math.abs(x - 334) * 0.18 - h * 35}) scale(${h})`}
            />
          );
        })}
        <path
          d="M130 180L180 143 330 166 440 147 530 135 600 116V180Z"
          opacity=".78"
        />
        {[473, 515, 539, 563, 584, 597].map((x, i) => (
          <use
            key={x}
            href="#fir"
            transform={`translate(${x} ${134 - i * 12}) scale(${1 + i * 0.22})`}
          />
        ))}
        <path d="M380 180Q520 155 600 140V180Z" />
        <path
          d="M280 50q7 -2 12 5q3 -9 12 -10 M319 33q5 0 8 4q2 -5 8 -6 M323 66q4 -1 7 3q2 -6 6 -6"
          stroke="currentColor"
          fill="none"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
