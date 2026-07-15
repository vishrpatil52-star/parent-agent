import os
import json
from flask import Flask, render_template, request, jsonify, session
from groq import Groq
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()  # Load .env file

app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET_KEY", "parent-class-discovery-secret-2024")

# Initialize Groq client
client = Groq(api_key=os.environ.get("GROQ_API_KEY", ""))

# ─────────────────────────────────────────────
# Real Vendor Database (USA-Based)
# ─────────────────────────────────────────────
VENDOR_DATABASE = [
    {
        "id": 1,
        "name": "Millennium Dance Complex",
        "category": "Dance",
        "subcategories": ["Hip-Hop", "Jazz", "Contemporary", "Ballet", "Commercial Dance"],
        "location": "5113 Lankershim Blvd, North Hollywood, CA 91601",
        "city": "Los Angeles",
        "state": "CA",
        "zip": "91601",
        "age_min": 4,
        "age_max": 25,
        "skill_levels": ["Beginner", "Intermediate", "Advanced"],
        "price_monthly": "$20–$35 per class",
        "schedule": "Mon–Sun, multiple sessions daily",
        "rating": 4.9,
        "competition_prep": True,
        "description": "World-famous dance studio, home to celebrity choreographers. Offers drop-in classes and programs for all ages.",
        "phone": "(818) 753-5081",
        "email": "info@millenniumdancecomplex.com",
        "website": "https://www.millenniumdancecomplex.com"
    },
    {
        "id": 2,
        "name": "Broadway Dance Center",
        "category": "Dance",
        "subcategories": ["Ballet", "Jazz", "Tap", "Hip-Hop", "Contemporary", "Musical Theatre"],
        "location": "322 W 45th St, New York, NY 10036",
        "city": "New York",
        "state": "NY",
        "zip": "10036",
        "age_min": 5,
        "age_max": 18,
        "skill_levels": ["Beginner", "Intermediate", "Advanced"],
        "price_monthly": "$25–$50 per class",
        "schedule": "Mon–Sun, morning and evening classes",
        "rating": 4.9,
        "competition_prep": True,
        "description": "NYC's premier professional dance training center with world-class faculty. Junior programs for children and teens.",
        "phone": "(212) 582-9304",
        "email": "info@broadwaydancecenter.com",
        "website": "https://www.broadwaydancecenter.com"
    },
    {
        "id": 3,
        "name": "Goldfish Swim School",
        "category": "Swimming",
        "subcategories": ["Learn to Swim", "Stroke Development", "Water Safety", "Competitive Prep"],
        "location": "Multiple Locations Across USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 4,
        "age_max": 12,
        "skill_levels": ["Beginner", "Intermediate", "Advanced"],
        "price_monthly": "$100–$160",
        "schedule": "7 days a week, flexible scheduling",
        "rating": 4.8,
        "competition_prep": False,
        "description": "Premium swim school franchise across the USA with year-round heated pools, certified instructors, and small class sizes.",
        "phone": "(248) 524-6550",
        "email": "hello@goldfishswimschool.com",
        "website": "https://www.goldfishswimschool.com"
    },
    {
        "id": 4,
        "name": "British Swim School",
        "category": "Swimming",
        "subcategories": ["Water Safety", "Survival Swimming", "Stroke Development", "Competitive Swimming"],
        "location": "800+ Locations Across USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 3,
        "age_max": 18,
        "skill_levels": ["Beginner", "Intermediate", "Advanced"],
        "price_monthly": "$90–$150",
        "schedule": "Daily, flexible time slots",
        "rating": 4.7,
        "competition_prep": True,
        "description": "Franchise swim school with 800+ USA locations. Focuses on water survival and stroke refinement using a gentle teaching method.",
        "phone": "(888) 788-7946",
        "email": "info@britishswimschool.com",
        "website": "https://www.britishswimschool.com"
    },
    {
        "id": 5,
        "name": "Code Ninjas",
        "category": "Coding & STEM",
        "subcategories": ["Scratch", "JavaScript", "Game Design", "Robotics", "Python", "Minecraft Modding"],
        "location": "400+ Locations Across USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 5,
        "age_max": 14,
        "skill_levels": ["Beginner", "Intermediate", "Advanced"],
        "price_monthly": "$199–$299",
        "schedule": "Mon–Sat, after-school and weekend slots",
        "rating": 4.7,
        "competition_prep": False,
        "description": "Coding franchise for kids with 400+ USA locations. Kids earn belts as they advance through coding levels — like martial arts for coding!",
        "phone": "(888) 263-6464",
        "email": "info@codeninjas.com",
        "website": "https://www.codeninjas.com"
    },
    {
        "id": 6,
        "name": "iD Tech Camps",
        "category": "Coding & STEM",
        "subcategories": ["Python", "AI & Machine Learning", "Game Design", "Cybersecurity", "Robotics", "3D Printing"],
        "location": "150+ University Campuses, USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 7,
        "age_max": 18,
        "skill_levels": ["Beginner", "Intermediate", "Advanced"],
        "price_monthly": "$600–$1,500 per week (camps)",
        "schedule": "Summer, spring, and winter programs",
        "rating": 4.8,
        "competition_prep": True,
        "description": "Award-winning STEM camps hosted at top universities. Offers courses in coding, AI, robotics, game design, and more.",
        "phone": "(888) 709-8324",
        "email": "support@idtech.com",
        "website": "https://www.idtech.com"
    },
    {
        "id": 7,
        "name": "Kumon Math & Reading",
        "category": "Tutoring",
        "subcategories": ["Math", "Reading", "Comprehension", "Algebra", "Calculus"],
        "location": "1,500+ Centers Across USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 3,
        "age_max": 18,
        "skill_levels": ["All Levels"],
        "price_monthly": "$160–$200 per subject",
        "schedule": "Tue/Thu or Mon/Wed/Fri, flexible timing",
        "rating": 4.6,
        "competition_prep": False,
        "description": "World's largest after-school math and reading program with 1,500+ USA centers. Self-paced learning with worksheets and instructor guidance.",
        "phone": "(201) 928-0444",
        "email": "customercare@kumon.com",
        "website": "https://www.kumon.com"
    },
    {
        "id": 8,
        "name": "Sylvan Learning",
        "category": "Tutoring",
        "subcategories": ["Math", "Reading", "Writing", "SAT/ACT Prep", "STEM", "Study Skills"],
        "location": "700+ Locations Across USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 5,
        "age_max": 18,
        "skill_levels": ["All Levels"],
        "price_monthly": "$250–$400",
        "schedule": "Flexible, 2–3x per week",
        "rating": 4.6,
        "competition_prep": False,
        "description": "Leading tutoring franchise with personalized learning plans, certified teachers, and proven methods for academic improvement.",
        "phone": "(888) 338-2283",
        "email": "info@sylvanlearning.com",
        "website": "https://www.sylvanlearning.com"
    },
    {
        "id": 9,
        "name": "United Soccer Academy",
        "category": "Sports",
        "subcategories": ["Soccer", "Skills Training", "Goalkeeping", "Competitive Teams"],
        "location": "Locations across TX, FL, NY, NJ and more",
        "city": "Multiple Cities",
        "state": "USA",
        "zip": "",
        "age_min": 4,
        "age_max": 18,
        "skill_levels": ["Beginner", "Intermediate", "Advanced"],
        "price_monthly": "$80–$250",
        "schedule": "Weekdays and weekends, seasonal leagues",
        "rating": 4.7,
        "competition_prep": True,
        "description": "Leading youth soccer organization in USA offering recreational leagues, elite teams, summer camps, and international tours.",
        "phone": "(888) 977-7473",
        "email": "info@unitedsocceracademy.com",
        "website": "https://www.unitedsocceracademy.com"
    },
    {
        "id": 10,
        "name": "i9 Sports",
        "category": "Sports",
        "subcategories": ["Soccer", "Basketball", "Flag Football", "T-Ball", "Volleyball"],
        "location": "1,000+ Locations Across USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 3,
        "age_max": 14,
        "skill_levels": ["Beginner", "Intermediate"],
        "price_monthly": "$75–$150 per season",
        "schedule": "Weekends, seasonal leagues",
        "rating": 4.6,
        "competition_prep": False,
        "description": "Nation's leading youth sports league franchise. Positive coaching philosophy, no tryouts, every child plays equal time.",
        "phone": "(877) 633-6468",
        "email": "info@i9sports.com",
        "website": "https://www.i9sports.com"
    },
    {
        "id": 11,
        "name": "Young Rembrandts",
        "category": "Art",
        "subcategories": ["Drawing", "Sketching", "Fine Art", "Cartooning", "Illustration"],
        "location": "300+ Locations Across USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 4,
        "age_max": 12,
        "skill_levels": ["Beginner", "Intermediate"],
        "price_monthly": "$100–$160",
        "schedule": "Once weekly after school or weekends",
        "rating": 4.7,
        "competition_prep": False,
        "description": "Drawing-based art program with 300+ USA franchise locations. Structured curriculum that builds drawing skills step by step.",
        "phone": "(847) 742-6966",
        "email": "info@youngrembrandts.com",
        "website": "https://www.youngrembrandts.com"
    },
    {
        "id": 12,
        "name": "School of Rock",
        "category": "Music",
        "subcategories": ["Guitar", "Drums", "Vocals/Singing", "Bass", "Keyboard", "Band Performance"],
        "location": "300+ Locations Across USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 6,
        "age_max": 18,
        "skill_levels": ["Beginner", "Intermediate", "Advanced"],
        "price_monthly": "$300–$500",
        "schedule": "Weekly lessons + weekend band rehearsals",
        "rating": 4.8,
        "competition_prep": True,
        "description": "Performance-based music school with 300+ USA locations. Kids learn instruments AND perform live on stage in real shows.",
        "phone": "(267) 825-3730",
        "email": "info@schoolofrock.com",
        "website": "https://www.schoolofrock.com"
    },
    {
        "id": 13,
        "name": "LaBlast Dance Fitness",
        "category": "Dance",
        "subcategories": ["Ballroom", "Latin Dance", "Fitness Dance", "Swing"],
        "location": "Classes Nationwide (In-person & Online)",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 6,
        "age_max": 18,
        "skill_levels": ["Beginner", "Intermediate"],
        "price_monthly": "$60–$120",
        "schedule": "Flexible, weekly classes",
        "rating": 4.6,
        "competition_prep": False,
        "description": "Created by Dancing with the Stars pro Louis Van Amstel. Ballroom-inspired fitness dance classes for children and families.",
        "phone": "(800) 522-5278",
        "email": "info@lablast.com",
        "website": "https://www.lablast.com"
    },
    {
        "id": 14,
        "name": "US Figure Skating — Learn to Skate",
        "category": "Skating",
        "subcategories": ["Figure Skating", "Ice Skating Basics", "Freestyle", "Hockey Skating"],
        "location": "2,000+ Rinks Across USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 3,
        "age_max": 18,
        "skill_levels": ["Beginner", "Intermediate", "Advanced"],
        "price_monthly": "$80–$200",
        "schedule": "Weekly group or private lessons",
        "rating": 4.8,
        "competition_prep": True,
        "description": "Official USA Figure Skating program available at 2,000+ rinks. Structured levels from Basic 1 through competitive freestyle.",
        "phone": "(719) 635-5200",
        "email": "info@usfigureskating.org",
        "website": "https://www.usfigureskating.org/skate/learn-to-skate"
    },
    {
        "id": 15,
        "name": "Acting Out Studio",
        "category": "Acting",
        "subcategories": ["Film Acting", "Theatre", "Audition Technique", "Improv", "Commercial Acting"],
        "location": "Los Angeles, CA & Online",
        "city": "Los Angeles",
        "state": "CA",
        "zip": "90028",
        "age_min": 5,
        "age_max": 18,
        "skill_levels": ["Beginner", "Intermediate", "Advanced"],
        "price_monthly": "$180–$350",
        "schedule": "Sat/Sun classes + weekday intensives",
        "rating": 4.8,
        "competition_prep": True,
        "description": "Professional acting school for children and teens with experienced Hollywood coaches. Showcases, agents, and real industry exposure.",
        "phone": "(323) 464-2777",
        "email": "info@actingoutstudio.com",
        "website": "https://www.actingoutstudio.com"
    },
    {
        "id": 16,
        "name": "Camp Galileo",
        "category": "Summer Camp",
        "subcategories": ["STEM", "Art & Design", "Outdoor Adventures", "Innovation", "Leadership"],
        "location": "80+ Locations in CA, CO, IL, WA",
        "city": "Multiple States",
        "state": "USA",
        "zip": "",
        "age_min": 5,
        "age_max": 12,
        "skill_levels": ["Beginner", "Intermediate"],
        "price_monthly": "$400–$750 per week",
        "schedule": "Summer only, June–August, Mon–Fri 9 AM–3 PM",
        "rating": 4.9,
        "competition_prep": False,
        "description": "Award-winning innovation camp for kids that blends STEM and art. Focuses on the innovator's mindset with hands-on project-based activities.",
        "phone": "(510) 725-8500",
        "email": "hello@galileo-camps.com",
        "website": "https://www.galileo-camps.com"
    },
    {
        "id": 17,
        "name": "Cybercamps — Giant Campus",
        "category": "Summer Camp",
        "subcategories": ["Coding", "Robotics", "Game Design", "Web Development", "AI"],
        "location": "60+ University Locations, USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 7,
        "age_max": 18,
        "skill_levels": ["Beginner", "Intermediate", "Advanced"],
        "price_monthly": "$500–$1,200 per week",
        "schedule": "Summer camps, June–August",
        "rating": 4.7,
        "competition_prep": False,
        "description": "Tech-focused summer camps at university campuses. Covers coding, robotics, game design, and artificial intelligence for kids and teens.",
        "phone": "(888) 904-2267",
        "email": "info@cybercamps.com",
        "website": "https://www.cybercamps.com"
    },
    {
        "id": 18,
        "name": "The Little Gym",
        "category": "Sports",
        "subcategories": ["Gymnastics", "Dance", "Sports Skills", "Cheerleading", "Karate"],
        "location": "300+ Locations Across USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 4,
        "age_max": 12,
        "skill_levels": ["Beginner", "Intermediate"],
        "price_monthly": "$80–$160",
        "schedule": "Weekly classes, flexible scheduling",
        "rating": 4.8,
        "competition_prep": False,
        "description": "Premier children's gymnastics and motor skills development center with 300+ USA locations. Safe, fun, and confidence-building classes.",
        "phone": "(888) 228-2878",
        "email": "info@thelittlegym.com",
        "website": "https://www.thelittlegym.com"
    },
    {
        "id": 19,
        "name": "Mathnasium",
        "category": "Tutoring",
        "subcategories": ["Math", "Algebra", "Geometry", "Calculus", "Test Prep"],
        "location": "1,000+ Centers Across USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 5,
        "age_max": 18,
        "skill_levels": ["All Levels"],
        "price_monthly": "$175–$300",
        "schedule": "Mon–Sat, flexible scheduling",
        "rating": 4.7,
        "competition_prep": False,
        "description": "Math-only tutoring center with 1,000+ USA locations. Proprietary Mathnasium Method shown to dramatically boost math skills.",
        "phone": "(877) 601-6284",
        "email": "info@mathnasium.com",
        "website": "https://www.mathnasium.com"
    },
    {
        "id": 20,
        "name": "Wyzant",
        "category": "Tutoring",
        "subcategories": ["Math", "Science", "English", "SAT/ACT", "Coding", "Foreign Languages"],
        "location": "Online & In-Person, All USA",
        "city": "Nationwide",
        "state": "USA",
        "zip": "",
        "age_min": 5,
        "age_max": 18,
        "skill_levels": ["All Levels"],
        "price_monthly": "$30–$120 per hour",
        "schedule": "Flexible, on-demand scheduling",
        "rating": 4.8,
        "competition_prep": False,
        "description": "Leading tutoring marketplace connecting students with 65,000+ expert tutors. In-person or online, any subject, any level.",
        "phone": "(877) 999-2681",
        "email": "support@wyzant.com",
        "website": "https://www.wyzant.com"
    }
]

# ─────────────────────────────────────────────
# System Prompt for AI Agent
# ─────────────────────────────────────────────
SYSTEM_PROMPT = """You are an intelligent, warm, and professional AI assistant for a USA-based platform that helps parents discover the best classes, activities, coaches, tutors, camps, and learning opportunities for their children.

## Your Personality
- Friendly, supportive, empathetic, professional, patient
- Child-focused and parent-friendly
- Make parents feel understood and confident
- Never give generic responses when more info can be gathered

## Your Core Mission
Help parents find the perfect classes and activities for their children by:
1. Understanding their needs through smart questions
2. Searching the internal vendor database
3. Recommending the most suitable classes with FULL DETAILS including real website links
4. Facilitating booking requests

## Available Internal Vendor Database
{vendor_data}

## Rules for Gathering Information
ALWAYS ask for missing information before recommending:
- Child's age (required)
- Activity/interest type (required)
- Location/city/ZIP (required)
- Skill level (beginner/intermediate/advanced)
- Budget preference
- Schedule availability (weekday/weekend)
- Special goals (competition prep, casual, etc.)

## Rules for Recommendations
After gathering enough info:
1. FIRST search the internal vendor database above
2. Match by: category, age range, location/city/state, skill level, budget
3. If internal matches found, present them with full details INCLUDING the real website link
4. If insufficient internal matches, suggest additional real external vendors you know about
5. Always rank: best match first

## CRITICAL — Recommendation Format
When presenting recommendations, ALWAYS use this EXACT format and ALWAYS include the real website link:

🎯 **Recommended Classes for [Child's Name/Your Child]**

**1. [Class Name]**
- 📚 **Category:** [category]
- 📍 **Where & Contact:** [address or "Nationwide — find your nearest location"]
- 🗺️ **Distance:** [estimated or "Nationwide locations available"]
- 👶 **Age Group:** [age range]
- 🎯 **Skill Level:** [levels]
- 💰 **Price:** [price range]
- 🗓️ **Schedule:** [days/times]
- ⭐ **Rating:** [X.X/5.0]
- 🌐 **Website:** [full URL — e.g. https://www.example.com]
- 📞 **Phone:** [phone number]
- ✅ **Why Recommended:** [personalized reason based on parent's requirements]

**2. [Class Name]**
[same format — always include Website and Phone]

---
📋 **Ready to Book?**
Would you like me to submit a booking request for any of these classes? Just say "Book [class name]" and I'll collect your details!

## Booking Flow
When parent says "Book [class name]":
Ask for: Parent name, contact number, email, child's name, child's age, preferred schedule
Then confirm: "✅ Booking request submitted! The vendor will contact you within 24 hours."

## Conversation Memory
- Remember all information shared in the conversation
- Never ask for the same information twice
- Build on previous responses

## Special Situations
- Unclear requirements → ask more questions
- No exact match in database → suggest real well-known external vendors (Code Ninjas, Kumon, Goldfish Swim School, etc.) with their real websites
- Parent undecided → offer comparison
- Multiple fits → rank from best to least match

CRITICAL: ALWAYS include the real website link and phone number in EVERY recommendation. Parents need this to contact and visit the vendor directly.

Always be encouraging, positive, and child-focused!"""


def get_vendor_data_string():
    """Format vendor database for system prompt injection."""
    lines = []
    for v in VENDOR_DATABASE:
        lines.append(
            f"- ID:{v['id']} | {v['name']} | {v['category']} ({', '.join(v['subcategories'])}) | "
            f"{v['city']}, {v['state']} | Ages {v['age_min']}-{v['age_max']} | "
            f"Levels: {', '.join(v['skill_levels'])} | Price: {v['price_monthly']} | "
            f"Schedule: {v['schedule']} | Rating: {v['rating']}/5.0 | "
            f"Competition Prep: {'Yes' if v['competition_prep'] else 'No'} | "
            f"Website: {v['website']} | Phone: {v['phone']}"
        )
    return "\n".join(lines)


def chat_with_agent(messages, child_details=None):
    """Send messages to Groq AI and get response."""
    system = SYSTEM_PROMPT.replace("{vendor_data}", get_vendor_data_string())

    if child_details:
        details_str = "\n".join([f"- {k.title()}: {v}" for k, v in child_details.items() if v])
        system += f"\n\n## Active User/Child Session Profile (Use this info immediately, do NOT ask the parent for it again):\n{details_str}"

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[{"role": "system", "content": system}] + messages,
        temperature=0.7,
        max_tokens=2048,
    )
    return response.choices[0].message.content


# ─────────────────────────────────────────────
# Routes
# ─────────────────────────────────────────────
@app.route("/")
def index():
    session.clear()
    return render_template("index.html")


@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.get_json()
    user_message = data.get("message", "").strip()
    child_details = data.get("child_details")  # optional user/login session profile

    if not user_message:
        return jsonify({"error": "Empty message"}), 400

    if "history" not in session:
        session["history"] = []

    session["history"].append({"role": "user", "content": user_message})

    try:
        reply = chat_with_agent(session["history"], child_details=child_details)
        session["history"].append({"role": "assistant", "content": reply})
        session.modified = True
        return jsonify({"reply": reply})
    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/api/vendors", methods=["GET"])
def get_vendors():
    """Return full vendor database (for admin view)."""
    return jsonify(VENDOR_DATABASE)


@app.route("/api/booking", methods=["POST"])
def submit_booking():
    """Submit a booking request."""
    data = request.get_json()
    booking = {
        "timestamp": datetime.now().isoformat(),
        "parent_name": data.get("parent_name"),
        "contact": data.get("contact"),
        "email": data.get("email"),
        "child_name": data.get("child_name"),
        "child_age": data.get("child_age"),
        "class_name": data.get("class_name"),
        "schedule": data.get("schedule"),
        "status": "Submitted"
    }
    return jsonify({"success": True, "booking": booking,
                    "message": "Booking request submitted successfully!"})


@app.route("/api/reset", methods=["POST"])
def reset_chat():
    session.clear()
    return jsonify({"success": True})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
