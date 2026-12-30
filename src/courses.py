"""Courses published on Udemy, shown on /courses/.

To add a new course: append one dict to COURSES (newest first is not required;
`published` decides the order). Everything else (menu, home band, search,
sitemap, structured data) updates from this list.

Lecture rows are (title, minutes, free_preview). Minutes come from Udemy's own
curriculum data, so the weekly totals on the page match what learners see there.
"""

UDEMY = "https://www.udemy.com"

COURSES = [
    {
        "slug": "ai-augmented-biotechnologist",
        "udemy_id": 7479007,
        "title": "The AI-Augmented Biotechnologist",
        "subtitle": "AI for Biology and Biotech",
        "headline": "AlphaFold, single-cell, CRISPR design and AI agents, taught with free browser tools and no code.",
        "published": "2026-12-07",
        "level": "All levels",
        "hours": 7.5,
        "lectures": 57,
        "quizzes": 6,
        "certificate": True,
        "language": "English",
        "url": UDEMY + "/course/the-ai-augmented-biotechnologist-ai-for-biology-and-biotech/",
        # Instructor referral link: sales through it pay the instructor 97% instead of 37%.
        "enrol": UDEMY + "/course/the-ai-augmented-biotechnologist-ai-for-biology-and-biotech/?referralCode=E3CE8A3499FD5494A52F",
        "image": "https://img-c.udemycdn.com/course/750x422/7479007_69b9.jpg",
        # Set to the YouTube video ID once the 77-second promo is on YouTube; until then the
        # promo slot shows the course image and opens the preview on Udemy.
        # Free-preview lectures always link to Udemy, which plays them there.
        "promo_youtube": "8US3W2f4lvM",
        "promo_seconds": 77,
        "list_price": "$49.99",
        # Udemy coupons, newest last. Times are UTC, copied from the Udemy Promotions page
        # (Udemy shows Pacific time: 2:30 AM PST = 10:30 UTC). The site shows whichever
        # coupon is valid at the moment a visitor opens the page, and hides the button when
        # none is. The monthly scheduled task appends the next coupon here on the 3rd.
        "coupons": [
            {"code": "AIBIOTECH-YT", "price": "$12.99", "discount": 74, "starts": "2026-12-07T10:30:00Z", "expires": "2027-01-07T10:30:00Z"},
        ],
        # A free full lesson already on the NexagenLabs YouTube channel.
        "free_lesson": {"youtube": "-2FTwWNuRac", "title": "Can you trust your AlphaFold model? pLDDT and PAE explained", "minutes": 11},
        "book": "ai-for-biotech",
        "outcomes": [
            "Run a protein structure prediction in AlphaFold Server and read pLDDT and PAE well enough to say what the model does not know.",
            "Use AI for literature, writing and figures without letting a fabricated citation or a misstated result through.",
            "Work with real single-cell atlases, CRISPR guide design and image segmentation in your browser, with no code.",
            "Judge an AI claim: find the denominator, spot leakage, check calibration, and decide whether a result would survive review.",
            "Build three portfolio projects that show you can both run the tools and judge what they return.",
        ],
        "audience": [
            ("Undergraduates", "who want to know which AI tools actually matter before applying for internships."),
            ("PhD students and postdocs", "using AlphaFold, single-cell data or CRISPR who want the caveats rather than the hype."),
            ("Lab scientists", "moving towards computational work who do not want to start by learning to code."),
            ("People in industry", "who need to understand and question what their computational team reports."),
        ],
        "requirements": [
            "An undergraduate-level background in biology or a related life science. No programming experience is needed.",
            "A computer with a web browser and a Google account. Every tool used in the course is free.",
        ],
        "weeks": [
            {"title": "Foundations", "focus": "What AI changes in the lab, the tools that matter, and a free AI setup you will use all course.", "lectures": [
                ("Week 1 reference pack", 7, True), ("Welcome", 4, True), ("From years to hours", 4, True),
                ("Five shifts in the lab", 5, False), ("The AI toolbox", 6, False), ("Machine learning, no math", 6, False),
                ("The data AI learns from", 5, False), ("Live demo: set up your free AI stack", 4, True)]},
            {"title": "Working with AI", "focus": "Prompting for science, catching hallucinations and fake citations, literature review, writing and figures.", "lectures": [
                ("Week 2 reference pack", 8, False), ("Prompting for science", 6, False), ("Live demo: from a vague question to a research prompt", 5, False),
                ("Catching hallucinations", 5, False), ("Live demo: catching a fake citation", 5, False), ("Literature review with AI", 7, False),
                ("Live demo: Gemini Notebook", 4, False), ("Live demo: Elicit and Consensus", 6, False), ("Writing with AI", 8, False),
                ("Live demo: figures with AI", 6, False), ("Lab management with AI", 8, False)]},
            {"title": "Proteins, predicted and designed", "focus": "How AlphaFold works, reading pLDDT and PAE, choosing a predictor, where predictions fail, and protein design.", "lectures": [
                ("Week 3 reference pack", 10, False), ("How AlphaFold works, in plain language", 9, False), ("Live demo: your first AlphaFold prediction", 7, False),
                ("Reading the scores, pLDDT and PAE", 8, False), ("Live demo: reading pLDDT and PAE", 7, True), ("Choosing a predictor", 7, False),
                ("Live demo: the AlphaFold Database", 7, False), ("Where predictions fail", 7, False), ("Designing new proteins", 8, False)]},
            {"title": "Drugs, cells and genomes", "focus": "The AI drug-discovery pipeline, virtual screening, single-cell analysis, CRISPR guide design and genomic language models.", "lectures": [
                ("Week 4 reference pack", 14, False), ("AI in drug discovery, the pipeline", 10, False), ("Live demo: a molecule and a target in the browser", 9, False),
                ("Virtual screening and binding affinity", 9, False), ("Single-cell analysis with AI", 12, False), ("Live: a single-cell dataset, no code", 9, False),
                ("CRISPR guide design with AI", 11, False), ("Live: designing guides", 10, False), ("Genomic language models", 11, False)]},
            {"title": "Seeing, deciding, automating", "focus": "AI for microscopy and image-based profiling, self-driving labs, AI agents, validation and biosecurity.", "lectures": [
                ("Week 5 reference pack", 10, False), ("Seeing with AI", 9, False), ("Live: segmenting your own cells, no code", 13, False),
                ("Image-based profiling, what one picture of a cell can tell you", 9, False), ("The lab that runs itself", 10, False), ("AI agents for science", 9, False),
                ("Live: an agent at work", 9, False), ("The validation bottleneck", 8, False), ("Biosecurity and responsible use", 9, False), ("Week 5 close", 4, False)]},
            {"title": "Proof, practice and a portfolio", "focus": "Clinical development and real-world evidence, reading AI papers critically, and three portfolio projects.", "lectures": [
                ("Week 6 reference pack", 9, False), ("From tool user to evidence producer", 7, False), ("AI in clinical development", 9, False),
                ("Real-world evidence", 8, False), ("How to read an AI paper without being fooled", 8, False), ("Your portfolio, three projects that prove it", 7, False),
                ("Where this work actually gets you hired", 7, False), ("Live: checking your own work", 9, False), ("Course close", 2, False)]},
        ],
        "bonus": [("Bonus lecture", 6, False)],
    },
]

# Free courses, shown above the paid course on /courses/ and on the home page.
# "live": False hides a course everywhere (use it if Udemy has not published it yet).
FREE_COURSES = [
    {
        "slug": "molecular-docking-for-beginners",
        "live": True,
        "udemy_id": 7522553,
        "title": "Molecular Docking for Beginners",
        "subtitle": "Dock a Drug and Check It",
        "headline": "Dock a real drug into a real protein in your browser, then prove the answer is right. Free tools, no code, no install.",
        "duration": "1 h 39 min", "lectures": 15, "quizzes": 1, "level": "Beginner",
        "url": UDEMY + "/course/molecular-docking-for-beginners-dock-a-drug-and-check-it/",
        "image": "https://img-c.udemycdn.com/course/750x422/7522553_f75f.jpg",
        "companion": "docking-without-training-wheels",
    },
]
FREE_COURSES = [c for c in FREE_COURSES if c["live"]]

for c in COURSES:
    for w in c["weeks"]:
        w["minutes"] = sum(m for _, m, _ in w["lectures"])
        w["free"] = sum(1 for *_, f in w["lectures"] if f)
    c["free_previews"] = sum(w["free"] for w in c["weeks"])
COURSES.sort(key=lambda c: c["published"], reverse=True)
