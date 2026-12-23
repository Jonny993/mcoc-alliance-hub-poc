/* @ds-bundle: {"format":4,"namespace":"MCOC","components":[{"name":"Icon"},{"name":"Button"},{"name":"Chip"},{"name":"BanChip"},{"name":"Badge"},{"name":"SeasonBadge"},{"name":"SegmentedControl"},{"name":"SearchField"},{"name":"Select"},{"name":"Avatar"},{"name":"ChampionCard"},{"name":"Node"},{"name":"StatTile"},{"name":"ProgressBar"},{"name":"ClassBar"},{"name":"Card"},{"name":"ListRow"},{"name":"PageTitle"},{"name":"AppNav"}]} */
(function () {
  function h() {
    return window.React.createElement.apply(window.React, arguments);
  }
  function cx() {
    return Array.prototype.filter.call(arguments, Boolean).join(" ");
  }
  function rest(p, keys) {
    var o = {};
    for (var k in p) if (keys.indexOf(k) < 0) o[k] = p[k];
    return o;
  }
  var CLASSES = ["Cosmic", "Tech", "Mutant", "Skill", "Science", "Mystic"];
  function clsVar(c) {
    return c ? "var(--class-" + String(c).toLowerCase() + ")" : "var(--accent)";
  }

  var PATHS = {
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/>',
    roster:
      '<rect x="3" y="4" width="7" height="7" rx="1.5"/><rect x="14" y="4" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    users:
      '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.8c2 .7 3.2 2.5 3.6 5.2"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    gem: '<path d="M6 3h12l4 6-10 12L2 9z"/><path d="M2 9h20M9 3l3 18 3-18"/>',
    more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
    filter: '<path d="M4 5h16l-6 8v5l-4 2v-7z"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    back: '<path d="M15 6l-6 6 6 6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    ban: '<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>',
  };
  function Icon(p) {
    var size = p.size || 22;
    return h("svg", {
      className: cx("mh-icon", p.className),
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: p.strokeWidth || 1.8,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": p.label ? undefined : true,
      role: p.label ? "img" : undefined,
      "aria-label": p.label,
      dangerouslySetInnerHTML: { __html: PATHS[p.name] || "" },
    });
  }
  Icon.names = Object.keys(PATHS);

  function Button(p) {
    var v = p.variant || "secondary",
      s = p.size || "md";
    return h(
      "button",
      Object.assign(
        { type: "button" },
        rest(p, ["variant", "size", "icon", "className", "children"]),
        { className: cx("mh-btn", "mh-btn-" + v, s !== "md" && "mh-btn-" + s, p.className) },
      ),
      p.icon && h(Icon, { name: p.icon, size: 18 }),
      p.children,
    );
  }

  function Chip(p) {
    return h(
      "button",
      Object.assign(
        { type: "button" },
        rest(p, ["selected", "count", "classColor", "className", "children"]),
        { className: cx("mh-chip", p.className), "aria-pressed": !!p.selected },
      ),
      p.classColor &&
        h("span", {
          className: "mh-chip-dot",
          style: { background: clsVar(p.classColor) },
          "aria-hidden": true,
        }),
      p.children,
      p.count != null && h("span", { className: "mh-chip-count" }, p.count),
    );
  }

  function BanChip(p) {
    return h(
      "span",
      { className: "mh-chip mh-chip-ban", title: "Banned" },
      h(Icon, { name: "ban", size: 16, label: "Banned" }),
      h("span", {
        className: "mh-chip-dot",
        style: { background: clsVar(p.classColor) },
        "aria-hidden": true,
      }),
      p.children,
    );
  }

  function Badge(p) {
    return h(
      "span",
      {
        className: cx(
          "mh-badge",
          p.tone && p.tone !== "neutral" && "mh-badge-" + p.tone,
          p.className,
        ),
      },
      p.children,
    );
  }
  function SeasonBadge(p) {
    return h(
      "span",
      { className: "mh-badge mh-badge-season" },
      p.inSeason ? "Season" : "Off season",
    );
  }

  function SegmentedControl(p) {
    var items = p.items || [],
      val = p.value;
    return h(
      "div",
      {
        role: "tablist",
        "aria-label": p.label,
        className: cx("mh-seg", p.fit && "mh-seg-fit", p.className),
      },
      items.map(function (it) {
        var on = it.value === val;
        return h(
          "button",
          {
            key: it.value,
            role: "tab",
            type: "button",
            "aria-selected": on,
            onClick: function () {
              p.onChange && p.onChange(it.value);
            },
          },
          h("span", null, it.label),
          it.hint != null && h("small", null, it.hint),
        );
      }),
    );
  }

  function SearchField(p) {
    return h(
      "label",
      { className: cx("mh-search", p.className) },
      h(Icon, { name: "search", size: 18 }),
      h(
        "input",
        Object.assign({ type: "search", "aria-label": p.placeholder }, rest(p, ["className"])),
      ),
    );
  }

  function Select(p) {
    return h(
      "button",
      Object.assign(
        { type: "button", "aria-haspopup": "listbox" },
        rest(p, ["className", "children"]),
        { className: cx("mh-select", p.className) },
      ),
      p.children,
      h(Icon, { name: "down", size: 16 }),
    );
  }

  function Avatar(p) {
    var t =
      p.initials ||
      String(p.name || "?")
        .split(/\s+/)
        .map(function (w) {
          return w[0];
        })
        .join("")
        .slice(0, 2)
        .toUpperCase();
    return h(
      "span",
      {
        className: cx("mh-avatar", p.round && "mh-avatar-round", p.className),
        "aria-hidden": true,
      },
      t,
    );
  }

  function initials(n) {
    var w = String(n)
      .replace(/\(.*\)/, "")
      .trim()
      .split(/[\s-]+/);
    return (w.length > 1 ? w[0][0] + w[1][0] : w[0][0]).toUpperCase();
  }
  function ChampionCard(p) {
    var sub =
      p.subtitle ||
      [p.championClass, p.sig != null ? "Sig " + p.sig : null].filter(Boolean).join(" · ");
    return h(
      p.onClick ? "button" : "div",
      {
        className: cx("mh-champ", p.className),
        style: { "--cls": clsVar(p.championClass) },
        onClick: p.onClick,
        type: p.onClick ? "button" : undefined,
      },
      h(
        "div",
        { className: "mh-champ-art" },
        h(
          "span",
          { className: "mh-champ-init", "aria-hidden": true },
          p.initials || initials(p.name),
        ),
        p.rarity && h("span", { className: "mh-champ-tag l" }, p.rarity),
        p.rank && h("span", { className: "mh-champ-tag r" }, p.rank),
        p.ascension && h("span", { className: "mh-champ-asc" }, p.ascension),
      ),
      h(
        "div",
        { className: "mh-champ-meta" },
        h("span", { className: "mh-champ-name" }, p.name),
        sub && h("span", { className: "mh-champ-sub" }, sub),
      ),
    );
  }

  function Node(p) {
    var v = p.variant || "default";
    return h(
      "button",
      Object.assign({ type: "button" }, rest(p, ["variant", "number", "defender", "className"]), {
        className: cx("mh-node", v !== "default" && "mh-node-" + v, p.className),
        "aria-label":
          "Node " +
          p.number +
          (p.defender ? ", " + p.defender : "") +
          (v === "mine" ? ", assigned to you" : ""),
      }),
      v === "fight" ? "N" + p.number : p.number,
      v === "fight" && p.defender && h("small", null, p.defender),
    );
  }

  function StatTile(p) {
    return h(
      "div",
      { className: cx("mh-stat", p.className) },
      h("span", { className: "mh-overline" }, p.label),
      h("span", { className: "mh-stat-value" }, p.value),
      p.hint && h("span", { className: "mh-stat-hint" }, p.hint),
    );
  }

  function ProgressBar(p) {
    var pct = Math.max(0, Math.min(100, (p.value / (p.max || 100)) * 100));
    return h(
      "div",
      {
        className: cx("mh-progress", p.className),
        role: "progressbar",
        "aria-valuenow": p.value,
        "aria-valuemax": p.max || 100,
        "aria-label": p.label,
        style: { "--bar": p.classColor ? clsVar(p.classColor) : undefined },
      },
      h("span", { style: { width: pct + "%" } }),
    );
  }
  function ClassBar(p) {
    return h(
      "div",
      { className: "mh-bar-row" },
      h("span", null, p.championClass),
      h(ProgressBar, {
        value: p.value,
        max: p.max,
        classColor: p.championClass,
        label: p.championClass,
      }),
      h("b", null, p.value),
    );
  }

  function Card(p) {
    return h(
      "section",
      { className: cx("mh-card", p.className) },
      p.title && h("h2", { className: "mh-section" }, p.title),
      p.children,
    );
  }

  function ListRow(p) {
    return h(
      p.href ? "a" : "div",
      { className: cx("mh-row", p.className), href: p.href },
      p.leading,
      h(
        "div",
        { className: "mh-row-main" },
        h("span", { className: "mh-row-title" }, p.title),
        p.meta && h("span", { className: "mh-row-meta" }, p.meta),
      ),
      (p.trailing || p.href) &&
        h(
          "span",
          { className: "mh-row-end" },
          p.trailing,
          p.href && !p.trailing && h(Icon, { name: "chevron", size: 18 }),
        ),
    );
  }

  function PageTitle(p) {
    return h(
      "div",
      {
        style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 },
      },
      h("h1", { className: "mh-title" }, p.children),
      p.actions,
    );
  }

  var NAV = [
    {
      group: "War",
      items: [
        ["war", "map", "War plan", "War"],
        ["defense", "shield", "Defense", "Defense"],
        ["counters", "target", "Counters", "Counters"],
        ["videos", "video", "Fight videos", "Videos"],
      ],
    },
    {
      group: "Alliance",
      items: [
        ["roster", "roster", "Roster", "Roster"],
        ["members", "users", "Members & invites", "Members"],
        ["stats", "chart", "Stats", "Stats"],
      ],
    },
    {
      group: "Database",
      items: [
        ["champions", "star", "Champions", "Champions"],
        ["relics", "gem", "Relics", "Relics"],
      ],
    },
  ];
  var BOTTOM = [
    ["war", "map", "War"],
    ["defense", "shield", "Defense"],
    ["roster", "roster", "Roster"],
    ["counters", "target", "Counters"],
    ["more", "more", "More"],
  ];
  function AppNav(p) {
    var v = p.variant || "bottom",
      cur = p.current;
    function link(id, ic, label, size) {
      return h(
        "a",
        {
          key: id,
          "aria-current": id === cur ? "page" : undefined,
          href: p.hrefFor ? p.hrefFor(id) : "#" + id,
        },
        h(Icon, { name: ic, size: size || 22 }),
        h("span", null, label),
      );
    }
    if (v === "bottom") {
      var inMore = ["videos", "members", "stats", "champions", "relics"].indexOf(cur) >= 0;
      return h(
        "nav",
        { "aria-label": "Main", className: "mh-nav mh-nav-bottom" },
        BOTTOM.map(function (b) {
          return h(
            "a",
            {
              key: b[0],
              "aria-current": b[0] === cur || (b[0] === "more" && inMore) ? "page" : undefined,
              href: "#" + b[0],
            },
            h(Icon, { name: b[1] }),
            h("span", null, b[2]),
          );
        }),
      );
    }
    if (v === "rail") {
      return h(
        "nav",
        { "aria-label": "Main", className: "mh-nav mh-nav-rail" },
        NAV.reduce(function (a, g) {
          return a.concat(
            g.items.map(function (i) {
              return link(i[0], i[1], i[3]);
            }),
          );
        }, []),
      );
    }
    return h(
      "nav",
      { "aria-label": "Main", className: "mh-nav mh-nav-side" },
      NAV.map(function (g) {
        return h(
          window.React.Fragment,
          { key: g.group },
          h("span", { className: "mh-overline" }, g.group),
          g.items.map(function (i) {
            return link(i[0], i[1], i[2], 18);
          }),
        );
      }),
    );
  }

  window.MCOC = Object.assign(window.MCOC || {}, {
    Icon: Icon,
    Button: Button,
    Chip: Chip,
    BanChip: BanChip,
    Badge: Badge,
    SeasonBadge: SeasonBadge,
    SegmentedControl: SegmentedControl,
    SearchField: SearchField,
    Select: Select,
    Avatar: Avatar,
    ChampionCard: ChampionCard,
    Node: Node,
    StatTile: StatTile,
    ProgressBar: ProgressBar,
    ClassBar: ClassBar,
    Card: Card,
    ListRow: ListRow,
    PageTitle: PageTitle,
    AppNav: AppNav,
    CLASSES: CLASSES,
  });
})();
