#!/usr/bin/env python3
"""
YMCA B.Tech All-Branches PYQ Scraper
Crawls all 14 B.Tech communities from https://dspace-jcboseust.refread.com,
downloads every verified PDF into papers/<branchId>/Sem_<sem>/<subject>/,
and generates data/papers.json with normalized subject & canonical equivalence keys.
"""

from __future__ import annotations

import concurrent.futures
import html as html_lib
import json
import os
import re
import ssl
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone

BASE = "https://dspace-jcboseust.refread.com"
ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT, "data")
PAPERS_DIR = os.path.join(ROOT, "papers")

CTX = ssl.create_default_context()

BRANCHES = [
    {
        "id": "Common",
        "name": "Common & Fresher Year",
        "shortCode": "Common",
        "dspaceHandle": "123456789/3520",
        "description": "Shared first-year and multi-branch papers across departments",
        "icon": "layers",
    },
    {
        "id": "CSE",
        "name": "Computer Science & Engg.",
        "shortCode": "CSE · DS · AIML",
        "dspaceHandle": "123456789/186",
        "description": "Computer Engineering, Data Science, and AI & Machine Learning",
        "icon": "terminal",
    },
    {
        "id": "IT",
        "name": "Information Technology",
        "shortCode": "IT",
        "dspaceHandle": "123456789/187",
        "description": "Information Technology core and elective question papers",
        "icon": "globe",
    },
    {
        "id": "RAI",
        "name": "Robotics & Artificial Intelligence",
        "shortCode": "RAI",
        "dspaceHandle": "123456789/1379",
        "description": "Mechanical Engineering (Robotics & Artificial Intelligence)",
        "icon": "cpu",
    },
    {
        "id": "ECE",
        "name": "Electronics & Communication",
        "shortCode": "ECE",
        "dspaceHandle": "123456789/191",
        "description": "Electronics and Communication Engineering",
        "icon": "radio",
    },
    {
        "id": "ENC",
        "name": "Electronics & Computer",
        "shortCode": "ENC",
        "dspaceHandle": "123456789/1731",
        "description": "Electronics and Computer Engineering",
        "icon": "chip",
    },
    {
        "id": "IoT",
        "name": "Electronics Engineering (IoT)",
        "shortCode": "IoT",
        "dspaceHandle": "123456789/1126",
        "description": "Electronics Engineering with specialization in IoT",
        "icon": "wifi",
    },
    {
        "id": "EIC",
        "name": "Electronics & Instrumentation",
        "shortCode": "EIC",
        "dspaceHandle": "123456789/1177",
        "description": "Electronics and Instrumentation Engineering",
        "icon": "gauge",
    },
    {
        "id": "ELX",
        "name": "Electronics Engineering",
        "shortCode": "ELX",
        "dspaceHandle": "123456789/1318",
        "description": "Electronics Engineering archive",
        "icon": "zap",
    },
    {
        "id": "EE",
        "name": "Electrical Engineering",
        "shortCode": "EE",
        "dspaceHandle": "123456789/188",
        "description": "Electrical Machines, Power Systems & Control",
        "icon": "bolt",
    },
    {
        "id": "ME",
        "name": "Mechanical Engineering",
        "shortCode": "ME",
        "dspaceHandle": "123456789/193",
        "description": "Mechanical Engineering (English medium)",
        "icon": "cog",
    },
    {
        "id": "ME-Hindi",
        "name": "Mechanical Engg. (Hindi)",
        "shortCode": "ME Hindi",
        "dspaceHandle": "123456789/194",
        "description": "Mechanical Engineering (Hindi / Bilingual medium)",
        "icon": "cog",
    },
    {
        "id": "CVL",
        "name": "Civil Engineering",
        "shortCode": "Civil",
        "dspaceHandle": "123456789/190",
        "description": "Structural, Geotechnical, Surveying & Infrastructure",
        "icon": "compass",
    },
    {
        "id": "ENV",
        "name": "Environmental Engineering",
        "shortCode": "ENV",
        "dspaceHandle": "123456789/2229",
        "description": "Environmental Science, Ecology & Pollution Control",
        "icon": "leaf",
    },
]

HANDLE_TO_BRANCH = {b["dspaceHandle"]: b for b in BRANCHES}

TYPO_FIXES = {
    "conrol": "control",
    "moblie": "mobile",
    "hybird": "hybrid",
    "mechanis": "mechanics",
    "mechnics": "mechanics",
    "matreilas": "materials",
    "matreial": "material",
    "electroincs": "electronics",
    "electornics": "electronics",
    "instrumenation": "instrumentation",
    "intrumentation": "instrumentation",
    "intergacting": "interfacing",
    "stocastic": "stochastic",
    "magnedc": "magnetic",
    "diyversity": "diversity",
    "biodiyversity": "biodiversity",
    "bio-diversity": "biodiversity",
    "learnign": "learning",
    "learing": "learning",
    "advaced": "advanced",
    "clinet": "client",
    "speach": "speech",
    "visulization": "visualization",
    "commtated": "commutated",
    "audltlng": "auditing",
    "engery": "energy",
    "qualtiy": "quality",
    "quatlity": "quality",
    "langauage": "language",
    "techiques": "techniques",
    "microbiolgy": "microbiology",
    "surverying": "surveying",
    "commuication": "communication",
    "plannnig": "planning",
    "traffice": "traffic",
    "contruction": "construction",
    "constrution": "construction",
    "assesment": "assessment",
    "hydrulic": "hydraulic",
    "concerete": "concrete",
    "rescouces": "resources",
    "microprocessro": "microprocessor",
    "inforamtion": "information",
    "codeing": "coding",
    "semiconductior": "semiconductor",
    "complier": "compiler",
    "artifical": "artificial",
    "coms": "cmos",
    "statstical": "statistical",
    "scince": "science",
    "engineeing": "engineering",
    "reappear": "",
    "re-appear": "",
}

CODE_TO_CANONICAL = [
    ("English & Technical Communication", "english-communication", ["HSMC-01", "HSMC01", "HSMC-101", "HSMC101", "AEC-112"]),
    ("Economics for Engineers", "economics", ["HSMC-02", "OEC-ME-452"]),
    ("Organizational Behaviour & Management", "management-org-behaviour", ["HSMC-03", "OEC-ME-444", "OEC-RAI-444"]),
    ("Finance & Accounting", "finance-accounting", ["HSMC-04", "OEC-ME-446"]),
    ("Message of Bhagavad Gita", "bhagavad-gita", ["MC-04", "AEC-106", "AEC-306"]),
    ("Environmental Sciences & Ecology", "environment-ecology", ["MC-03", "MCEVS-01", "MCEVS01"]),
    ("Natural Resources & Biodiversity Conservation", "natural-resources-biodiversity", ["MCEVS-02", "MCEVS02", "MCEUS-02", "VAC-107"]),
    ("Environmental Pollution & Waste Management", "env-pollution-sanitation", ["MCEVS-03", "MCEVS03"]),
    ("Constitution of India", "constitution-of-india", ["MC-01", "MC01", "VAC-112"]),
    ("Essence of Indian Traditional Knowledge", "indian-traditional-knowledge", ["MC-02", "VAC-115"]),
    ("Universal Human Values", "universal-human-values", ["VAC-105", "VAC-309", "VAC01", "VAC02"]),
    ("Discrete Mathematics", "discrete-mathematics", ["PCC-CS-401"]),
    ("Computer Architecture & Organization", "computer-architecture", ["PCC-CS-402", "PCC-CS-405", "PCC-DS-503"]),
    ("Operating Systems", "operating-systems", ["PCC-CS-403", "PCC-CS-406"]),
    ("Advanced Operating Systems", "advanced-operating-systems", ["PEC-CS-S-701", "PEC-CSS-701"]),
    ("Design & Analysis of Algorithms", "daa", ["PCC-CS-404", "PCC-CS-407"]),
    ("Database Management Systems", "dbms", ["PCC-CS-501", "PCC-CS-504", "PCC-DS-301", "PCC-AI-504"]),
    ("Formal Languages, Automata & Compiler Design", "automata-compiler", ["PCC-CS-502"]),
    ("Object Oriented Programming", "oops", ["PCC-CS-503", "PCC-CS-505", "PCC-DS-402"]),
    ("Intelligent Systems", "intelligent-systems", ["PCC-CS-601", "PCC-CS-603"]),
    ("Computer Networks", "computer-networks", ["PCC-CS-602", "PCC-CS-604", "PCC-DS-405", "PCC-IT-501"]),
    ("Cryptography & Network Security", "cryptography-security", ["PEC-CS-A-703"]),
    ("High Speed Networks", "high-speed-networks", ["OEC-CS-702-IV"]),
    ("Mobile Ad Hoc Networks", "mobile-ad-hoc-networks", ["IT-308"]),
    ("Statistics-I", "statistics-1", ["BSC-DS-302"]),
    ("Statistics-II", "statistics-2", ["BSC-DS-401"]),
    ("Mathematics for Data Science", "math-data-science", ["BSC-DS-301"]),
    ("Linear Algebra & Numerical Methods", "linear-algebra-numerical", ["BSC-301-RAI", "BSC-301RAI", "MTU-215"]),
    ("Mathematics-II", "mathematics-2", ["BSC-106", "BSCH-106", "MTU-142", "MTU-144", "MTU-146", "MTU-148", "MTU-150"]),
    ("Mathematics-III", "mathematics-3", ["BSC-301", "BSCH-301", "BSC-201", "MTU-211", "MTU-213"]),
    ("Probability & Statistics", "probability-statistics", ["BSC-RAI-501", "ELBS-321", "EC-502", "MTU-217"]),
    ("Additive Manufacturing", "additive-manufacturing", ["PCC-RAI-701"]),
    ("Mechanical Vibrations", "mechanical-vibrations", ["PCC-RAI-703"]),
    ("NC & CNC Manufacturing", "nc-cnc-manufacturing", ["PEC-RAI-715", "PEC-ME-625"]),
    ("CAD / CAM", "cad-cam", ["PCC-ME-601", "PCC-RAI-501"]),
    ("Manufacturing Technology", "manufacturing-technology", ["PCC-ME-602"]),
    ("Welding Technology", "welding-technology", ["PEC-ME-605"]),
    ("Kinematics & Dynamics of Machines", "kinematics-dynamics", ["PCC-ME-403", "PCC-ME-502", "PCC-RAI-401"]),
    ("Entrepreneurship Development", "entrepreneurship", ["OEC-ME-450", "OEC-RAI-450"]),
    ("Total Quality Management", "total-quality-management", ["PEC-ME-702", "PEC-ME-743", "PEC-RAI-704"]),
    ("Electrical Machine Design", "electrical-machine-design", ["ELPE-512"]),
    ("High Voltage Engineering", "high-voltage-engineering", ["ELPE-714", "EL-414"]),
    ("HVDC Transmission Systems", "hvdc-transmission", ["ELPE-712"]),
    ("Electrical Measurement & Instrumentation", "electrical-measurement", ["ELPC-602", "OEL-502", "EEN-402"]),
    ("NNFLC (Neural Networks & Fuzzy Logic)", "nnflc", ["EEN-EL5-704"]),
    ("Essentials of Internet of Things", "essentials-of-iot", ["EE-IOT-501"]),
    ("Embedded IoT", "embedded-iot", ["EE-IOT-602"]),
    ("Mobile App Development for IoT", "mobile-app-iot", ["EE-IOT-701"]),
    ("Engineering Mechanics", "engineering-mechanics", ["ESC-203A", "ESC-303RAI", "ESC-303-RAI"]),
    ("Basics of Solid Mechanics", "solid-mechanics", ["PCC-CE205", "PCC-CED205", "PCC-CED-205"]),
    ("Building Materials & Testing", "building-materials", ["PCC-CED203", "PCC-CV207"]),
    ("Engineering Economics & Costing", "estimation-costing", ["PCC-CE309", "OEC-CED-403-2"]),
    ("Structural Analysis", "structural-analysis", ["PCC-CED302", "PCC-CE303"]),
    ("Design of Concrete Structures", "design-concrete-structures", ["PCC-CED308", "PCC-CE300"]),
    ("Design of Steel Structures", "design-steel-structures", ["PCC-CED402"]),
    ("Wastewater Engineering", "wastewater-engineering", ["PCC-CED306"]),
    ("Air & Noise Pollution Control", "air-noise-pollution", ["PCC-EED303", "OEC-ME-510", "PEC-CV403", "PEC-CED-302-3"]),
    ("Solid & Hazardous Waste Management", "solid-hazardous-waste", ["PCC-EED302", "OEC-ME-509", "OES-301"]),
    ("Environmental Microbiology", "environmental-microbiology", ["PCC-EED301", "PCC-ENV-504"]),
    ("Environmental Chemistry & Climate", "environmental-chemistry", ["PEC-EED-302", "PEC-EED401"]),
    ("Intelligent Instrumentation", "intelligent-instrumentation", ["OEL-503", "OEL503", "EIEL-503"]),
    ("Introduction to MEMS", "mems", ["EIEL-704"]),
]

CANONICAL_RULES = [
    ("Linear Algebra & Numerical Methods", "linear-algebra-numerical", ["linear algebra and numerical", "numerical method"]),
    ("Mathematics-III", "mathematics-3", [r"\bmathematics[-\s]*(?:iii|3)\b", r"\bmaths?[-\s]*(?:iii|3)\b", "calculus and ordinary differential equations"]),
    ("Mathematics-II", "mathematics-2", [r"\bmathematics[-\s]*(?:ii|2)\b", r"\bmaths?[-\s]*(?:ii|2)\b", "ordinary differential equations and complex", "calculus, ordinary differential equations and complex"]),
    ("Probability & Statistics", "probability-statistics", ["probability and statistic", "probability theory", "stochastic process"]),
    ("Mathematics-I", "mathematics-1", [r"\bmathematics[-\s]*(?:i|1|l)\b", r"\bmaths?[-\s]*(?:i|1)\b", r"^mathematics$", "calculus and linear algebra", "calculus, multivariable calculus", "calculus and differential equations"]),
    ("Mathematics for Data Science", "math-data-science", ["mathematics for data science"]),
    ("Statistics-I", "statistics-1", [r"\bstatistics[-\s]*(?:i|1)\b"]),
    ("Statistics-II", "statistics-2", [r"\bstatistics[-\s]*(?:ii|2)\b"]),
    ("Environmental Chemistry & Climate", "environmental-chemistry", ["environmental soil chemistry", "atmospheric chemistry", "environmental chemistry"]),
    ("Chemistry", "chemistry", ["chemistry"]),
    ("Physics (Waves, Optics & Electromagnetism)", "physics-waves-em", ["waves and optics", "wave and optics", "electromagnetism", "electromagnetic theory"]),
    ("Physics (Mechanics)", "physics-mechanics", ["physics (mechanics)", "mechanics & optics", "bsc101b", "phu-145"]),
    ("Physics (Semiconductor & Optics)", "physics-semi", ["semiconductor physics", "optoelectronics", "laser physics", "lasers and optics", "optics and laser", "laser and optics", "fiber optics and laser"]),
    ("Programming for Problem Solving", "pps", ["programming for problem solving", "problem solving", r"\bc programming\b"]),
    ("Programming in Python", "python-programming", ["programming in python"]),
    ("Data Analysis Using Python", "data-analysis-python", ["data analysis using python"]),
    ("Workshop / Manufacturing Practices", "workshop-practice", ["workshop", "manufacturing practice"]),
    ("Engineering Graphics & Design", "engineering-graphics", ["engineering graphics", "engineering drawing"]),
    ("Engineering Economics & Costing", "estimation-costing", ["estimation and costing"]),
    ("Economics for Engineers", "economics", ["economics for engineer", "economic for engineer", "engineering economics"]),
    ("Finance & Accounting", "finance-accounting", ["finance and accounting", "financial management"]),
    ("Economic Policies in India", "economic-policies-india", ["economic policies in india"]),
    ("English & Technical Communication", "english-communication", ["effective technical communication", "technical communication", "corporate communication", "rhetorical communication", "essentials of communication", r"\benglish\b", "humanities"]),
    ("Soft Skills & Interpersonal Communication", "soft-skills", ["soft skill", "personality development"]),
    ("Natural Resources & Biodiversity Conservation", "natural-resources-biodiversity", ["natural resources", "biodiversity conservation"]),
    ("Environmental Pollution & Waste Management", "env-pollution-sanitation", ["pollution, waste management and sanitation"]),
    ("Geo-Environmental Engineering", "geo-environmental", ["geo-environmental"]),
    ("Environmental Impact Assessment", "environmental-impact-assessment", ["environmental impact"]),
    ("Environmental Health and Safety", "environmental-health-safety", ["environmental health and safety"]),
    ("Environmental Ethics, Law and Regulations", "environmental-ethics-law", ["environmental ethics"]),
    ("Environmental Management & Sustainable Development", "environmental-management-sd", ["environmental management and sustainable"]),
    ("Environmental Engineering", "environmental-engineering", ["environmental engineering"]),
    ("Environmental Sciences & Ecology", "environment-ecology", ["environment and ecology", "environmental studies", "environmental science", "environment science", "paryavaran vigyan", "basic environmental", r"\bevs\b"]),
    ("Constitution of India", "constitution-of-india", ["constitution of india", "indian constitution", "भारतीय संविधान"]),
    ("Essence of Indian Traditional Knowledge", "indian-traditional-knowledge", ["traditional knowledge"]),
    ("Message of Bhagavad Gita", "bhagavad-gita", ["bhagavad gita", "bhagwat gita", "bhagavad geeta", "bhagwat geeta"]),
    ("Universal Human Values", "universal-human-values", ["universal human values", "universal value", "understanding harmony"]),
    ("Environmental Microbiology", "environmental-microbiology", ["environmental microbiology"]),
    ("Biology for Engineers", "biology", ["biology"]),
    ("Data Structures & Algorithms", "data-structures", ["data structure", r"\bdsa\b"]),
    ("Design & Analysis of Algorithms", "daa", ["design and analysis of algorithm", "designs and analysis of algorithm", "analysis and design of algorithm"]),
    ("Database Management Systems", "dbms", ["database management", "fundamentals to database", "fundamental of database", "database system"]),
    ("Formal Languages, Automata & Compiler Design", "automata-compiler", ["formal language", "automata", "compiler design"]),
    ("Distributed Operating Systems", "distributed-operating-systems", ["distributed operating system"]),
    ("Advanced Operating Systems", "advanced-operating-systems", ["advanced operating system"]),
    ("Operating Systems", "operating-systems", ["operating system"]),
    ("High Speed Networks", "high-speed-networks", ["high speed network"]),
    ("Mobile Ad Hoc Networks", "mobile-ad-hoc-networks", ["mobile ad hoc", "mobile adhoc"]),
    ("Computer Networks", "computer-networks", ["computer network"]),
    ("Object Oriented Programming", "oops", ["object oriented programming", "object-oriented programming"]),
    ("Discrete Mathematics", "discrete-mathematics", ["discrete structure", "discrete mathematics", "mathematical foundation of computer"]),
    ("Computer Architecture & Organization", "computer-architecture", ["computer architecture", "computer organization", "digital electronics and computer organization"]),
    ("Digital Electronics", "digital-electronics", ["digital electronic", "digital system design"]),
    ("Analog Electronic Circuits", "analog-electronics", ["analog electronic", "analog circuit"]),
    ("Electronic Devices", "electronic-devices", ["electronic device", "electronics device", "semiconductor device"]),
    ("Network Theory", "network-theory", ["network theory"]),
    ("Electrical Circuit Analysis", "electrical-circuit-analysis", ["circuit analysis"]),
    ("Basic Electrical Engineering", "basic-electrical-engineering", ["basic electrical", "basics electrical", "electrical technology", "बेसिक्स ऑफ इलेक्ट्रिकल"]),
    ("Basics of Electronics Engineering", "basic-electronics", ["basic electronic", "basics of electronic", "elements of electronic"]),
    ("Basics of Mechanical Engineering", "basics-of-mechanical-engineering", ["basics of mechanical", "elements of mechanical", "basic mechanical engineering", "fundamentals of mechanical engineering", r"^mechanical engineering$"]),
    ("Signals & Systems", "signals-systems", ["signal and system", "signals and system", "signals & system", "theory of signal", "signal processing techniques"]),
    ("Digital Signal Processing", "dsp", ["digital signal processing"]),
    ("Communication Systems", "communication-systems", ["communication system", "communication engineering", "analog communication", "digital communication", "analog and digital communication", "principle of communication"]),
    ("Control Systems", "control-systems", ["control system", "feedback control", "automatic control"]),
    ("Microprocessors & Microcontrollers", "microprocessor-microcontroller", ["microprocessor", "microcontroller"]),
    ("Electromagnetic Waves & Fields", "em-fields", ["electromagnetic wave", "electromagnetic field", "electro magnetic field", "magnetic wave"]),
    ("Intelligent Systems", "intelligent-systems", ["intelligent system"]),
    ("Robotics & Artificial Intelligence", "robotics-ai-survey", ["robotics and artificial intelligence"]),
    ("Artificial Intelligence", "artificial-intelligence", ["artificial intelligence", "expert system", "principles of artificial intelligence"]),
    ("Machine Learning", "machine-learning", ["machine learning"]),
    ("Deep Learning & Neural Networks", "deep-learning", ["deep learning", "neural network"]),
    ("NNFLC (Neural Networks & Fuzzy Logic)", "nnflc", [r"\bnnflc\b"]),
    ("Soft Computing", "soft-computing", ["soft computing"]),
    ("Data Mining", "data-mining", ["data mining"]),
    ("Data Analytics", "data-analytics", ["data analytics"]),
    ("Data Acquisition & Visualization", "data-acquisition-visualization", ["data acquisition", "visualization"]),
    ("Big Data Fundamentals", "big-data", ["big data"]),
    ("Business Intelligence & Predictive Analysis", "business-intelligence", ["business intelligence"]),
    ("Speech & Natural Language Processing", "nlp-speech", ["natural language processing"]),
    ("Cloud Computing", "cloud-computing", ["cloud computing"]),
    ("Cryptography & Network Security", "cryptography-security", ["cryptography"]),
    ("Cyber Laws & Security", "cyber-security", ["cyber law", "cyber security", "network security"]),
    ("Software Testing", "software-testing", ["software testing"]),
    ("Software Engineering", "software-engineering", ["software engineering"]),
    ("Web Technology & Information Retrieval", "web-technology", ["web tech", "internet and web", "web & internet", "web and internet", "information retrieval"]),
    ("Advanced Client-Server Technology", "client-server-tech", ["client server technology", "client-server"]),
    ("Unix & Shell Programming", "unix-shell", ["unix", "shell programming"]),
    ("Essentials of Internet of Things", "essentials-of-iot", ["essentials of internet of things"]),
    ("Embedded IoT", "embedded-iot", ["embedded iot"]),
    ("Mobile App Development for IoT", "mobile-app-iot", ["mobile app development for iot", "mobile app development of iot"]),
    ("Introduction to IoT", "iot", ["internet of things", r"\biot\b"]),
    ("Wireless & Mobile Communication", "wireless-mobile-comm", ["wireless communication", "mobile communication", "wireless sensor network", "wireless and mobile"]),
    ("Fiber Optic Communication", "fiber-optic-comm", ["fiber optic", "optical fiber"]),
    ("Antenna & Wave Propagation", "antenna-propagation", ["antenna"]),
    ("Microwave & Radar Engineering", "microwave-radar", ["microwave"]),
    ("Information Theory & Coding", "information-theory-coding", ["information theory"]),
    ("Error Correcting Codes", "error-correcting-codes", ["error correcting"]),
    ("Digital Image & Video Processing", "image-video-processing", ["image processing", "image and video"]),
    ("CMOS Design", "cmos-design", ["cmos", "mosic"]),
    ("VLSI Design", "vlsi-design", ["vlsi design"]),
    ("Hardware Description Language for VLSI", "hdl-vlsi", ["hardware description"]),
    ("Embedded System Design", "embedded-systems", ["embedded system"]),
    ("Integrated Circuit Design", "ic-design", ["integrated circuit"]),
    ("Introduction to MEMS", "mems", [r"\bmems\b"]),
    ("Electrical Measurement & Instrumentation", "electrical-measurement", ["electrical measurement", "measurement and instrumentation", r"\bemi\b"]),
    ("Intelligent Instrumentation", "intelligent-instrumentation", ["intelligent instrumentation", "virtual intelligent"]),
    ("Virtual Instrumentation", "virtual-instrumentation", ["virtual instrumentation"]),
    ("Industrial Process Control", "industrial-process-control", ["industrial process control"]),
    ("Sensors, Signal Conditioning & Telemetry", "sensors-telemetry", ["signal conditioning", "telemetry"]),
    ("Engineering Mechanics", "engineering-mechanics", ["engineering mechanic", "इंजीनियरिंग यांत्रिकी"]),
    ("Materials Engineering", "materials-engineering", ["material engineering", "materials engineering", "material science", "materials science"]),
    ("Basics of Solid Mechanics", "solid-mechanics", ["solid mechanics", "solids mechanics"]),
    ("Advanced Mechanics of Materials", "advanced-mechanics-materials", ["advanced mechanics of material", "basics of mechanics of material"]),
    ("Strength of Materials", "strength-of-materials", ["strength of material"]),
    ("Fluid Mechanics & Machines", "fluid-mechanics", ["fluid mechanic", "fluid machine"]),
    ("Hydraulic Engineering", "hydraulic-engineering", ["hydraulic engineering"]),
    ("Thermodynamics", "thermodynamics", ["applied thermodynamic", "thermodynamic"]),
    ("Heat & Mass Transfer", "heat-mass-transfer", ["heat and mass transfer"]),
    ("Refrigeration & Air Conditioning", "rac", ["refrigeration", "air conditioning", "air-conditioning"]),
    ("Electrical Machine Design", "electrical-machine-design", ["electrical machine design"]),
    ("Design of Machine Elements", "design-machine-elements", ["design of machine element", "machine design"]),
    ("Kinematics & Dynamics of Machines", "kinematics-dynamics", ["kinematics of robot", "kinematics of machine", "theory of machine", "dynamics of machine", "मशीन की गतिविज्ञान"]),
    ("Mechanical Vibrations", "mechanical-vibrations", ["mechanical vibration"]),
    ("CAD / CAM", "cad-cam", ["cad/cam", "cad cam", "computer aided design", "cam and automation"]),
    ("Mechatronics System Design", "mechatronics", ["mechatronic"]),
    ("NC & CNC Manufacturing", "nc-cnc-manufacturing", ["numeric control", "nc, cnc", "cnc programming"]),
    ("Additive Manufacturing", "additive-manufacturing", ["additive manufacturing"]),
    ("Flexible Manufacturing Systems", "flexible-manufacturing", ["flexible manufacturing"]),
    ("Automation in Manufacturing", "automation-manufacturing", ["automation in manufacturing", "automation and manufacturing"]),
    ("Internal Combustion Engines", "ic-engines", ["internal combustion"]),
    ("Automobile Engineering", "automobile-engineering", ["automobile engineering"]),
    ("Manufacturing Technology", "manufacturing-technology", ["manufacturing technology"]),
    ("Welding Technology", "welding-technology", ["welding technology"]),
    ("Manufacturing Processes", "manufacturing-processes", ["manufacturing process", "metal cutting"]),
    ("Total Quality Management", "total-quality-management", ["total quality", "कुल गुणवत्ता"]),
    ("Operations Research", "operations-research", ["operations research", "operation research", "operational research"]),
    ("Electronic Design", "electronic-design", ["electronic design", "electronics design"]),
    ("Industrial Engineering", "industrial-engineering", ["industrial engineering"]),
    ("Marketing Management", "marketing-management", ["marketing management"]),
    ("Organizational Behaviour & Management", "management-org-behaviour", ["organizational behaviour", "organisational behaviour", "organizational behavior", "organisational behavior", "human resource", "management 1", "principles of management", "मानव संसाधन"]),
    ("Entrepreneurship Development", "entrepreneurship", ["entrepreneur"]),
    ("Non-Conventional & Renewable Energy", "renewable-energy", ["non-conventional", "wind and solar", "renewable energy"]),
    ("Fundamentals & Architecture of Electric Vehicles", "ev-fundamentals-arch", ["architecture of electric vehicle"]),
    ("Energy Storage Systems for Electric Vehicles", "ev-energy-storage", ["energy storage systems for"]),
    ("Electric Drives & Controllers for Electric Vehicles", "ev-drives-controllers", ["electric drives and controllers"]),
    ("Modelling & Design of Electric Vehicles", "ev-modelling-design", ["modelling and design of electric"]),
    ("Electrical & Hybrid Vehicles", "electric-hybrid-vehicles", ["hybrid vehicle", "electric vehicle"]),
    ("Electrical Machines", "electrical-machines", ["electrical machine", "electric machine", "dc machine", "synchronous machine", "engineering machines"]),
    ("Electrical Drives", "electrical-drives", ["electrical drive", "electric drive"]),
    ("Power Electronics", "power-electronics", ["power electronics"]),
    ("Line-Commutated & Active PWM Rectifiers", "pwm-rectifiers", ["pwm rectifier", "line commutated", "line-commutated"]),
    ("Electrical Energy Conservation & Auditing", "energy-conservation-auditing", ["energy conservation"]),
    ("Industrial Electrical Systems", "industrial-electrical-systems", ["industrial electrical"]),
    ("Power Quality & FACTS", "power-quality-facts", [r"\bfacts\b"]),
    ("Power Plant Engineering", "power-plant-engineering", ["power plant"]),
    ("High Voltage Engineering", "high-voltage-engineering", ["high voltage"]),
    ("HVDC Transmission Systems", "hvdc-transmission", ["hvdc"]),
    ("Power Systems", "power-systems", ["power system", "switchgear"]),
    ("Building Materials & Testing", "building-materials", ["building material"]),
    ("Engineering Geology", "engineering-geology", ["geology"]),
    ("Disaster Preparedness & Management", "disaster-management", ["disaster preparedness", "disaster management"]),
    ("Surveying & Geomatics", "surveying", ["surveying", "geomatics", "geomatic engineering"]),
    ("GIS & Remote Sensing", "gis-remote-sensing", ["remote sensing", r"\bgis\b"]),
    ("Soil Mechanics", "soil-mechanics", ["soil mechanics", "soil mechanism"]),
    ("Foundation Engineering", "foundation-engineering", ["foundation engineering"]),
    ("Geotechnical Engineering", "geotechnical-engineering", ["geotechnical engineering"]),
    ("Hydrology & Water Resources Engineering", "hydrology-water-resources", ["hydrology"]),
    ("Irrigation Engineering", "irrigation-engineering", ["irrigation engineering"]),
    ("Highway Engineering", "highway-engineering", ["highway engineering", "highway construction"]),
    ("Railway & Airport Engineering", "railway-airport-engineering", ["railway"]),
    ("Traffic & Transportation Engineering", "transportation-engineering", ["transportation engineering", "traffic analysis"]),
    ("Structural Analysis", "structural-analysis", ["structural analysis", "structural engineering"]),
    ("Design of Concrete Structures", "design-concrete-structures", ["design of concrete", "reinforced concrete", r"\brcc\b"]),
    ("Design of Steel Structures", "design-steel-structures", ["design of steel"]),
    ("Earthquake Resistant Structures", "earthquake-structures", ["earthquake"]),
    ("Sustainable Construction Practices", "sustainable-construction", ["sustainable construction"]),
    ("Metro & Tunnel Engineering", "metro-tunnel", ["metro and tunnel", "metro system"]),
    ("Construction Planning & Management", "construction-planning", ["construction planning", "construction engineering management"]),
    ("Water Engineering Design & Applications", "water-engineering-design", ["water engineering design"]),
    ("Water Quality & Supply", "water-quality-supply", ["water quality", "water supply"]),
    ("Wastewater Engineering", "wastewater-engineering", ["wastewater", "waste water"]),
    ("Air & Noise Pollution Control", "air-noise-pollution", ["air and noise", "air noise"]),
    ("Solid & Hazardous Waste Management", "solid-hazardous-waste", ["solid and hazardous", "waste management in daily", "industrial waste"]),
]


def fetch(url: str, binary: bool = False):
    last_err = None
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X)"})
            with urllib.request.urlopen(req, context=CTX, timeout=30) as r:
                data = r.read()
            return data if binary else data.decode("utf-8", "ignore")
        except Exception as e:
            last_err = e
            time.sleep(0.7 * (attempt + 1))
    raise last_err


def clean(s: str) -> str:
    return html_lib.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", s))).strip()


def slug_folder(name: str) -> str:
    s = re.sub(r"[^A-Za-z0-9 _-]+", "", name).strip()
    s = re.sub(r"\s+", " ", s)
    return s[:64] or "General"


ACRONYM_WORDS = {
    "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "DC", "AC", "RF", "VLSI", "CAD", "CAM",
    "CNC", "IOT", "AI", "ML", "DSP", "DBMS", "OS", "EVS", "MEMS", "CMOS", "PWM", "FACTS",
    "GIS", "NET", "UNIX", "IT", "SQL", "IPR", "MOS", "HDL", "NNFLC", "EMI", "PSS",
    "CAPS", "EMEC", "EMES", "HVDC", "EV", "RFID",
}
SMALL_WORDS = {"and", "of", "in", "to", "for", "with", "the", "on", "using", "by", "from", "at"}
UNICODE_CONFUSABLES = str.maketrans({
    "\u0410": "A", "\u0430": "a", "\u0421": "C", "\u0441": "c", "\u0415": "E", "\u0435": "e",
    "\u0417": "3", "\u0437": "3",
    "\u041c": "M", "\u043c": "m", "\u041e": "O", "\u043e": "o", "\u0420": "P", "\u0440": "p",
    "\u0422": "T", "\u0442": "t", "\u041d": "H", "\u041a": "K", "\u0412": "B", "\u0425": "X",
    "\u0119": "e", "\u2014": "-", "\u2013": "-", "\u00b7": " ",
})


def _match_kw(kw: str, low: str) -> bool:
    if kw.startswith("^"):
        base_low = re.sub(r"\s+", " ", re.sub(r"[\(\[][^)\]]*[\)\]]", " ", low)).strip()
        return bool(re.search(kw, base_low))
    if kw.startswith(r"\b"):
        return bool(re.search(kw, low))
    return kw in low


def clean_subject_and_key(raw_title: str) -> tuple[str, str]:
    t = html_lib.unescape(raw_title or "").translate(UNICODE_CONFUSABLES).strip()
    t = t.replace("Mechanica!", "Mechanical").replace("mechanica!", "mechanical")
    t = re.sub(r"\.(?=[a-z])", " ", t)
    for bad, good in TYPO_FIXES.items():
        t = re.sub(rf"\b{re.escape(bad)}\b", good, t, flags=re.I)

    low = re.sub(r"\s+", " ", t.lower()).strip()
    code_str = extract_code(t)
    codes = [c.strip().upper() for c in code_str.split("/") if c.strip()]
    for canon_name, canon_key, code_prefixes in CODE_TO_CANONICAL:
        if canon_key == "environment-ecology" and ("bhagwat" in low or "bhagavad" in low):
            continue
        for pref in code_prefixes:
            p_u = pref.upper()
            if any(c == p_u or c.startswith(p_u + "-") or c.startswith(p_u + "/") for c in codes):
                return canon_name, canon_key

    for canon_name, canon_key, kws in CANONICAL_RULES:
        if canon_key == "basic-electronics" and "physics" in low:
            continue
        if canon_key == "chemistry" and "biochemistry" in low:
            continue
        if canon_key == "artificial-intelligence" and "machine learning" in low:
            continue
        if canon_key == "mathematics-1" and re.search(r"\bmathematics[-\s]*(?:ii|iii|2|3)\b|\bmaths?[-\s]*(?:ii|iii|2|3)\b", low):
            continue
        if canon_key == "mathematics-2" and re.search(r"\bmathematics[-\s]*(?:iii|3)\b|\bmaths?[-\s]*(?:iii|3)\b", low):
            continue
        if canon_key == "english-communication" and ("economics" in low or "english/hindi" in low):
            continue
        if any(_match_kw(k, low) for k in kws):
            return canon_name, canon_key

    # Clean non-mapped titles cleanly
    cleaned = re.sub(r"[\(\[][^)\]]*[\)\]]", " ", t)
    cleaned = cleaned.replace("(", " ").replace(")", " ").replace("[", " ").replace("]", " ")
    if re.search(r"[A-Za-z]{3,}", cleaned):
        cleaned = re.sub(r"[\u0900-\u097F]+", " ", cleaned)
    cleaned = re.sub(r"[/|]+", " ", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip(" -–—:,.")
    if not cleaned:
        cleaned = re.sub(r"\s+", " ", t).strip(" -–—:,.")[:64] or "General"

    # Acronym-preserving smart Title Case across ALL non-canonical titles (eliminates case duplicates)
    words = cleaned.split()
    formatted = []
    for idx, w in enumerate(words):
        wu = w.upper()
        if wu in ACRONYM_WORDS:
            formatted.append("IoT" if wu == "IOT" else wu)
        elif idx > 0 and w.lower() in SMALL_WORDS:
            formatted.append(w.lower())
        else:
            formatted.append(w[:1].upper() + w[1:].lower())
    cleaned = " ".join(formatted)[:64].strip()
    key = re.sub(r"[^a-z0-9]+", "-", cleaned.lower()).strip("-")
    if key.endswith("s") and len(key) > 5 and not key.endswith(("ss", "ics")):
        key_norm = key[:-1]
    else:
        key_norm = key
    return cleaned, key_norm or "general"


def extract_code(title: str) -> str:
    codes = re.findall(
        r"\b(?:EE-IOT-[A-Z0-9/-]*\d[A-Z0-9/-]*|(?:IT|EC|ELBS)-\d{3}(?:-[A-Z0-9]+)?(?!\d)|(?:PCC|PEC|BSC|BSCH|OEC|ESC|MC|VAC|AEC|HSMC|RAU|MTU|MEU|PHU|CHU|ELU|EEU|ECU|CEU|CDU|CSU|IOU|CVU|ENU|ECC|ECP|ECPEL|ELPC|ELPE|ELOE|OEL|EIEL|EEN|ECEL|CED|EED)[A-Z0-9/-]*)\b",
        title,
        re.I,
    )
    return " / ".join(dict.fromkeys(c.upper() for c in codes))


def parse_semester(crumbs: list[str], title: str) -> int:
    for c in crumbs:
        m = re.search(r"\b([1-8])(?:st|nd|rd|th)?\s+semester\b", c, re.I)
        if m:
            return int(m.group(1))
    # Infer semester from standard course code digit (e.g. PCC-RAI-504 -> Sem 5, ESC-301 -> Sem 3)
    m2 = re.search(r"-(?:10|20|30|40|50|60|70|80)\d\b|-(?:[1-8])0\d\b", title)
    if m2:
        digit = re.search(r"[1-8]", m2.group(0))
        if digit:
            return int(digit.group(0))
    return 0


def infer_year(crumbs: list[str], date_str: str, title: str) -> str:
    for src in [date_str, *reversed(crumbs), title]:
        if src:
            m = re.search(r"\b(20[12]\d)\b", src)
            if m:
                return m.group(1)
    return "Unknown"


def discover_branch_handles(branch: dict) -> list[tuple[str, str, str]]:
    """Return list of (branch_id, item_handle, item_title) via DSpace discover pages."""
    b_id = branch["id"]
    b_handle = branch["dspaceHandle"]
    items = []
    seen = set()
    page_num = 1
    while True:
        url = f"{BASE}/xmlui/handle/{b_handle}/discover?rpp=100&etal=0&group_by=none&page={page_num}"
        page = fetch(url)
        hits = re.findall(
            r'<div class="artifact-title">\s*<a[^>]+href="/xmlui/handle/(123456789/\d+)"[^>]*>(.*?)</a>',
            page,
            re.S,
        )
        new_c = 0
        for h, raw_t in hits:
            if h not in seen:
                seen.add(h)
                items.append((b_id, h, clean(raw_t)))
                new_c += 1
        if f"page={page_num + 1}" in page and new_c > 0:
            page_num += 1
        else:
            break
    print(f"  Discovered {b_id:8s}: {len(items)} items", flush=True)
    return items


def _is_valid_pdf_file(path: str) -> bool:
    try:
        if not os.path.exists(path) or os.path.getsize(path) <= 1000:
            return False
        with open(path, "rb") as f:
            return f.read(5) == b"%PDF-"
    except OSError:
        return False


def _deterministic_paper_id(branch_id: str, hid: str, raw_name: str) -> str:
    import hashlib
    digest = hashlib.sha1(f"{branch_id}:{hid}:{raw_name}".encode("utf-8")).hexdigest()[:8]
    return f"{branch_id.lower()}-{hid}-{digest}"


def _is_known_stale_classification(prev: dict, new_rec: dict) -> bool:
    """Detect records whose saved classification matches a known previous classifier bug."""
    low = (new_rec.get("title") or "").lower()
    old_subj = prev.get("subject") or ""
    old_key = prev.get("canonicalKey") or ""
    if "environmental chemistry" in low and old_subj == "Chemistry":
        return True
    if "mechanism" in low and "mechanics" in old_subj.lower() and "soil" not in low:
        return True
    if "laser" in low and old_key == "physics-semi" and new_rec.get("canonicalKey") != "physics-semi":
        return True
    return False


def _lookup_prev(
    branch_id: str,
    dspace_url: str,
    filename: str,
    prev_by_branch_dspace: dict | None,
    prev_unique_dspace: dict | None,
) -> dict | None:
    if prev_by_branch_dspace:
        hit = prev_by_branch_dspace.get((branch_id, dspace_url, filename))
        if hit is not None:
            return hit
    if prev_unique_dspace:
        return prev_unique_dspace.get((dspace_url, filename))
    return None


def _is_removed(branch_id: str, dspace_url: str, filename: str, removed_keys: set | None) -> bool:
    if not removed_keys:
        return False
    return (branch_id, dspace_url, filename) in removed_keys or (None, dspace_url, filename) in removed_keys


def process_item(
    task: tuple[str, str, str],
    prev_by_dspace: dict | None = None,
    prev_unique_dspace: dict | None = None,
    removed_keys: set | None = None,
    multi_branch_handles: set | None = None,
) -> tuple[list[dict], bool]:
    b_id, item_handle, fallback_title = task
    out = []
    failed = False
    try:
        ipage = fetch(f"{BASE}/xmlui/handle/{item_handle}")
        crumbs = [
            clean(c)
            for c in re.findall(r'<li class="ds-trail-link[^"]*"[^>]*>(.*?)</li>', ipage, re.S)
        ]
        m_h1 = re.search(r'<h2[^>]*class="[^"]*first-page-header[^"]*"[^>]*>(.*?)</h2>', ipage, re.S)
        title = clean(m_h1.group(1)) if m_h1 else fallback_title
        if not title:
            title = fallback_title

        m_date = re.search(r'<span class="date">([^<]+)</span>', ipage)
        date_str = m_date.group(1).strip() if m_date else ""
        year = infer_year(crumbs, date_str, title)
        sem = parse_semester(crumbs, title)
        subj, canon_key = clean_subject_and_key(title)

        # Preserve known RAI Sem 7 Communication Systems misfiling fix
        if b_id == "RAI" and sem == 7 and canon_key == "communication-systems":
            sem = 5

        pdfs = list(
            dict.fromkeys(
                html_lib.unescape(p)
                for p in re.findall(r'href="(/xmlui/bitstream/handle/[^"]+\.pdf[^"]*)"', ipage, re.I)
            )
        )
        hid = item_handle.split("/")[-1]
        dspace_url = f"{BASE}/xmlui/handle/{item_handle}"
        for p_href in pdfs:
            raw_name = urllib.parse.unquote(p_href.split("/")[-1].split("?")[0])
            raw_name = re.sub(r'[\\/:*?"<>|\x00-\x1f]', "_", raw_name).strip() or f"paper_{hid}.pdf"
            if _is_removed(b_id, dspace_url, raw_name, removed_keys):
                continue
            stem, ext = os.path.splitext(raw_name)
            fname = f"{year}_{stem}_{hid}{ext or '.pdf'}"
            sem_folder = f"Sem_{sem}" if sem > 0 else "Misc"
            rel_path = os.path.join("papers", b_id, sem_folder, slug_folder(subj), fname)
            out_path = os.path.join(ROOT, rel_path)

            fallback_map = None if (multi_branch_handles and item_handle in multi_branch_handles) else prev_unique_dspace
            prev = _lookup_prev(b_id, dspace_url, raw_name, prev_by_dspace, fallback_map)
            prev_rel = prev.get("path") if prev else None
            prev_abs = os.path.join(ROOT, prev_rel) if prev_rel else None

            if prev_abs and _is_valid_pdf_file(prev_abs):
                # Reuse existing local PDF (prevents downloading a duplicate copy when subject folder changes)
                rel_path = prev_rel
                sz = os.path.getsize(prev_abs)
            elif _is_valid_pdf_file(out_path):
                sz = os.path.getsize(out_path)
            else:
                os.makedirs(os.path.dirname(out_path), exist_ok=True)
                data = fetch(BASE + p_href, binary=True)
                if data[:5] != b"%PDF-":
                    failed = True
                    continue
                tmp_file = out_path + ".tmp"
                try:
                    with open(tmp_file, "wb") as f:
                        f.write(data)
                    os.replace(tmp_file, out_path)
                except Exception:
                    try:
                        os.remove(tmp_file)
                    except OSError:
                        pass
                    raise
                sz = len(data)

            out.append(
                {
                    "id": _deterministic_paper_id(b_id, hid, raw_name),
                    "branchId": b_id,
                    "semester": sem,
                    "subject": subj,
                    "canonicalKey": canon_key,
                    "title": title.translate(UNICODE_CONFUSABLES),
                    "courseCode": extract_code(title.translate(UNICODE_CONFUSABLES)),
                    "year": year,
                    "date": date_str or year,
                    "filename": raw_name,
                    "path": rel_path.replace(os.sep, "/"),
                    "sizeBytes": sz,
                    "dspaceUrl": dspace_url,
                    "uploadedByAdmin": False,
                    "tier": "core",
                }
            )
    except Exception as e:
        failed = True
        print(f"  [ERR] {b_id} {item_handle}: {e}")
    return out, failed


def carry_forward_failed(
    records: list[dict],
    prev_dspace_papers: list[dict],
    failed_items: set[tuple[str, str]],
    multi_branch_handles: set[str],
    removed_keys: set,
) -> int:
    if not failed_items:
        return 0
    failed_unique_handles = {h for _, h in failed_items if h not in multi_branch_handles}
    seen_rec_keys = {(r.get("branchId"), r.get("dspaceUrl"), r.get("filename")) for r in records}
    seen_rec_handles = set()
    for r in records:
        du = r.get("dspaceUrl") or ""
        parts = du.rstrip("/").split("/")[-2:]
        if len(parts) == 2:
            seen_rec_handles.add(("/".join(parts), r.get("filename")))
    carried_forward = 0
    for p in prev_dspace_papers:
        du = p.get("dspaceUrl") or ""
        handle_parts = du.rstrip("/").split("/")[-2:]
        p_handle = "/".join(handle_parts) if len(handle_parts) == 2 else ""
        rk = (p.get("branchId"), du, p.get("filename"))
        exact_match = (p.get("branchId"), p_handle) in failed_items and rk not in seen_rec_keys
        rebranched_match = (
            p_handle in failed_unique_handles
            and (p_handle, p.get("filename")) not in seen_rec_handles
        )
        if exact_match or rebranched_match:
            if not _is_removed(p.get("branchId", ""), du, p.get("filename", ""), removed_keys):
                records.append(dict(p))
                seen_rec_keys.add(rk)
                if p_handle:
                    seen_rec_handles.add((p_handle, p.get("filename")))
                carried_forward += 1
    return carried_forward


def main():
    import sys
    allow_shrink = "--allow-shrink" in sys.argv[1:]
    reclassify = "--reclassify" in sys.argv[1:]
    t0 = time.time()
    os.makedirs(DATA_DIR, exist_ok=True)
    os.makedirs(PAPERS_DIR, exist_ok=True)
    out_path = os.path.join(DATA_DIR, "papers.json")

    prev_papers: list[dict] = []
    removed_list: list[dict] = []
    if os.path.exists(out_path):
        try:
            with open(out_path, "r", encoding="utf-8") as f:
                prev_json = json.load(f)
            if isinstance(prev_json, dict):
                prev_papers = prev_json.get("papers", [])
                if isinstance(prev_json.get("removed"), list):
                    removed_list = [r for r in prev_json["removed"] if isinstance(r, dict) and r.get("dspaceUrl") and r.get("filename")]
        except Exception as e:
            print(f"[WARN] Could not read existing papers.json ({e}); aborting to avoid data loss.", flush=True)
            sys.exit(1)

    removed_keys = {(r.get("branchId") or None, r["dspaceUrl"], r["filename"]) for r in removed_list}
    prev_by_path = {p.get("path"): p for p in prev_papers if p.get("path")}
    prev_by_dspace = {
        (p.get("branchId"), p.get("dspaceUrl"), p.get("filename")): p
        for p in prev_papers
        if p.get("branchId") and p.get("dspaceUrl") and p.get("filename")
    }
    pair_buckets: dict[tuple[str, str], list[dict]] = {}
    for p in prev_papers:
        if p.get("dspaceUrl") and p.get("filename"):
            pair_buckets.setdefault((p["dspaceUrl"], p["filename"]), []).append(p)
    # Fallback only for unambiguous single-record pairs (preserves manually re-branched papers)
    prev_unique_dspace = {k: v[0] for k, v in pair_buckets.items() if len(v) == 1}
    preserved_manual = [
        p for p in prev_papers
        if p.get("uploadedByAdmin") or not p.get("dspaceUrl")
    ]
    prev_dspace_papers = [p for p in prev_papers if not p.get("uploadedByAdmin") and p.get("dspaceUrl")]
    prev_dspace_count = len(prev_dspace_papers)
    prev_branch_counts: dict[str, int] = {}
    for p in prev_dspace_papers:
        bid = p.get("branchId")
        if bid:
            prev_branch_counts[bid] = prev_branch_counts.get(bid, 0) + 1

    print("=== Step 1: Discovering all B.Tech items across 14 communities ===", flush=True)
    all_tasks = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        for batch in ex.map(discover_branch_handles, BRANCHES):
            all_tasks.extend(batch)

    # Deduplicate by (branchId, itemHandle)
    uniq_tasks = list(dict.fromkeys(all_tasks))
    handle_branches: dict[str, set[str]] = {}
    for b_id, item_h, _ in uniq_tasks:
        handle_branches.setdefault(item_h, set()).add(b_id)
    multi_branch_handles = {h for h, bs in handle_branches.items() if len(bs) > 1}
    print(f"\nTotal discovered items: {len(uniq_tasks)}. Downloading PDFs across 16 workers...", flush=True)

    records = []
    failed_items: set[tuple[str, str]] = set()
    done = 0
    worker = lambda t: (
        t[0],
        t[1],
        *process_item(
            t,
            prev_by_dspace=prev_by_dspace,
            prev_unique_dspace=prev_unique_dspace,
            removed_keys=removed_keys,
            multi_branch_handles=multi_branch_handles,
        ),
    )
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as ex:
        for b_id, item_h, res, failed in ex.map(worker, uniq_tasks, chunksize=4):
            done += 1
            records.extend(res)
            if failed:
                failed_items.add((b_id, item_h))
            if done % 100 == 0 or done == len(uniq_tasks):
                print(f"  Progress: {done}/{len(uniq_tasks)} items processed ({len(records)} PDFs ready, {len(failed_items)} failed) [{time.time()-t0:.1f}s]", flush=True)

    # Carry forward previous records for any failed item so transient errors never silently drop papers
    carried_forward = carry_forward_failed(records, prev_dspace_papers, failed_items, multi_branch_handles, removed_keys)
    if carried_forward:
        print(f"  [SAFEGUARD] Carried forward {carried_forward} existing paper(s) from {len(failed_items)} failed item(s).", flush=True)

    # Shrink guards: abort if total OR any branch with >= 5 papers drops below 90%
    if not allow_shrink:
        if prev_dspace_count > 0 and len(records) < int(prev_dspace_count * 0.9):
            print(
                f"[ABORT] Scraped DSpace count ({len(records)}) is below 90% of existing ({prev_dspace_count}). "
                f"Keeping existing papers.json untouched (pass --allow-shrink to override).",
                flush=True,
            )
            sys.exit(1)
        new_branch_counts: dict[str, int] = {}
        for r in records:
            bid = r.get("branchId")
            if bid:
                new_branch_counts[bid] = new_branch_counts.get(bid, 0) + 1
        shrunk_branches = [
            f"{bid}: {new_branch_counts.get(bid, 0)}/{cnt}"
            for bid, cnt in sorted(prev_branch_counts.items())
            if cnt >= 5 and new_branch_counts.get(bid, 0) < int(cnt * 0.9)
        ]
        if shrunk_branches:
            print(
                f"[ABORT] Branch count dropped below 90%: {', '.join(shrunk_branches)}. "
                f"Keeping existing papers.json untouched (pass --allow-shrink to override).",
                flush=True,
            )
            sys.exit(1)

    # Preserve existing manual overrides while allowing targeted classifier fixes (or full --reclassify)
    merged = []
    seen_paths = set()
    reclassified_count = 0
    for r in records:
        if _is_removed(r.get("branchId", ""), r.get("dspaceUrl", ""), r.get("filename", ""), removed_keys):
            continue
        r_handle = "/".join((r.get("dspaceUrl") or "").split("/")[-2:])
        fallback_map = None if r_handle in multi_branch_handles else prev_unique_dspace
        prev = prev_by_path.get(r["path"]) or _lookup_prev(
            r.get("branchId", ""),
            r.get("dspaceUrl", ""),
            r.get("filename", ""),
            prev_by_dspace,
            fallback_map,
        )
        if prev:
            fix_class = reclassify or _is_known_stale_classification(prev, r)
            if fix_class:
                reclassified_count += 1
            keep_fields = ("id", "branchId", "semester", "title", "year", "tier", "path") if fix_class else (
                "id", "branchId", "semester", "subject", "canonicalKey", "title", "courseCode", "year", "tier", "path"
            )
            for field in keep_fields:
                if prev.get(field) not in (None, ""):
                    r[field] = prev[field]
            # Fill missing courseCode when newly extracted by improved regex
            if not r.get("courseCode"):
                r["courseCode"] = extract_code(r.get("title", ""))
        if r["path"] not in seen_paths:
            seen_paths.add(r["path"])
            merged.append(r)

    for p in preserved_manual:
        if p.get("path") not in seen_paths:
            seen_paths.add(p.get("path"))
            merged.append(p)

    merged.sort(
        key=lambda r: (
            r["branchId"],
            r["semester"] if r["semester"] > 0 else 99,
            r["subject"],
            -int(r["year"]) if str(r.get("year", "")).isdigit() else 0,
            r["id"],
        )
    )

    out_json = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "totalPapers": len(merged),
        "branches": BRANCHES,
        "papers": merged,
    }
    if removed_list:
        out_json["removed"] = removed_list
    tmp_path = out_path + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(out_json, f, indent=2, ensure_ascii=False)
    os.replace(tmp_path, out_path)

    print(
        f"\nCOMPLETE in {time.time()-t0:.1f}s: {len(merged)} PDFs indexed "
        f"({len(preserved_manual)} admin/non-DSpace preserved, {reclassified_count} reclassified, "
        f"{len(removed_list)} removed tombstones kept) across {len(BRANCHES)} branches.",
        flush=True,
    )


if __name__ == "__main__":
    main()
