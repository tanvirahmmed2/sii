export const adminNavData = [
    {
        "title": "Class",
        "module": "routine",
        "children": [
            {
                "title": "Departments",
                "module": "routine",
                "path": "/class/departments"
            },
            {
                "title": "Info",
                "module": "routine",
                "path": "/class/departments/info"
            },
            {
                "title": "Heads",
                "module": "routine",
                "path": "/class/departments/heads"
            },
            {
                "title": "Classes",
                "module": "routine",
                "path": "/class/classes"
            },
            {
                "title": "Year",
                "module": "routine",
                "path": "/class/years"
            },
            {
                "title": "Semesters",
                "module": "routine",
                "path": "/class/semesters"
            },
            {
                "title": "Setup",
                "module": "routine",
                "path": "/class/setup"
            },
            {
                "title": "Sections",
                "module": "routine",
                "path": "/class/sections"
            },
            {
                "title": "Subjects",
                "module": "routine",
                "path": "/class/subjects"
            },
            {
                "title": "Academic Subjects",
                "module": "routine",
                "path": "/class/academic-subjects"
            },
            {
                "title": "Educational Expenses",
                "module": "routine",
                "path": "/class/educational-expenses"
            },
            {
                "title": "Academic Expenses",
                "module": "routine",
                "path": "/class/academic-expenses"
            },
            {
                "title": "Routine",
                "module": "routine",
                "path": "/class/routine"
            },
            {
                "title": "Teachers",
                "module": "routine",
                "path": "/class/teachers"
            },
            {
                "title": "Classrooms",
                "module": "lms",
                "path": "/class/classrooms"
            }
        ]
    },
    {
        "title": "Courses",
        "module": "lms",
        "children": [
            {
                "title": "Courses",
                "module": "lms",
                "path": "/courses"
            },
            {
                "title": "Contents",
                "module": "lms",
                "path": "/courses/contents"
            },
            {
                "title": "Discussions",
                "module": "lms",
                "path": "/courses/chat"
            }
        ]
    },
    {
        "title": "Students",
        "module": "sis",
        "children": [
            {
                "title": "Directory",
                "module": "sis",
                "path": "/students/directory"
            },
            {
                "title": "Registration",
                "module": "sis",
                "path": "/students/register"
            },
            {
                "title": "Verify",
                "module": "sis",
                "path": "/students/verify"
            },
            {
                "title": "Update",
                "module": "sis",
                "children": [
                    {
                        "title": "Basic",
                        "module": "sis",
                        "path": "/students/update/basic"
                    },
                    {
                        "title": "Academic",
                        "module": "sis",
                        "path": "/students/update/academic"
                    },
                    {
                        "title": "Address",
                        "module": "sis",
                        "path": "/students/update/address"
                    },
                    {
                        "title": "Guardians",
                        "module": "sis",
                        "path": "/students/update/guardians"
                    },
                    {
                        "title": "Image",
                        "module": "sis",
                        "path": "/students/update/images"
                    }
                ]
            },
            {
                "title": "Migration",
                "module": "sis",
                "children": [
                    {
                        "title": "General",
                        "module": "sis",
                        "path": "/students/migration/general"
                    },
                    {
                        "title": "Merit",
                        "module": "sis",
                        "path": "/students/migration/merit"
                    }
                ]
            },
            {
                "title": "Delete",
                "module": "sis",
                "path": "/students/delete"
            },
            {
                "title": "Dropout Students",
                "module": "sis",
                "path": "/students/exits/dropout"
            },
            {
                "title": "Transferred Students",
                "module": "student-transferred",
                "path": "/students/exits/transferred"
            },
            {
                "title": "Graduated Students",
                "module": "graduated-students",
                "path": "/students/exits/graduated"
            },
            {
                "title": "Rusticated Students",
                "module": "student-rusticated",
                "path": "/students/exits/rusticated"
            },
            {
                "title": "All Exits Registry",
                "module": "sis",
                "path": "/students/exits"
            },
            {
                "title": "Search",
                "module": "sis",
                "children": [
                    {
                        "title": "Single",
                        "module": "sis",
                        "path": "/students/search/single"
                    },
                    {
                        "title": "Filtered",
                        "module": "sis",
                        "path": "/students/search/filtered"
                    }
                ]
            }
        ]
    },
    {
        "title": "Admissions",
        "module": "admissions",
        "children": [
            {
                "title": "Circulars",
                "module": "admissions",
                "path": "/admissions/circulars"
            },
            {
                "title": "Update",
                "module": "admissions",
                "path": "/admissions/circulars/update"
            },
            {
                "title": "Applicants",
                "module": "admissions",
                "path": "/admissions/applicants"
            },
            {
                "title": "Incomplete",
                "module": "admissions",
                "path": "/admissions/incomplete"
            },
            {
                "title": "Marks",
                "module": "admissions",
                "path": "/admissions/marks"
            },
            {
                "title": "Selection",
                "module": "admissions",
                "path": "/admissions/selection"
            },
            {
                "title": "Results",
                "module": "admissions",
                "path": "/admissions/results"
            },
            {
                "title": "Enrollment",
                "module": "admissions",
                "path": "/admissions/enrollment"
            },
            {
                "title": "Spams",
                "module": "admissions",
                "path": "/admissions/spam"
            }
        ]
    },
    {
        "title": "Attendance",
        "module": "attendance",
        "children": [
            {
                "title": "Days",
                "module": "attendance",
                "path": "/class/days"
            },
            {
                "title": "Periods",
                "module": "attendance",
                "path": "/class/periods"
            },
            {
                "title": "Record",
                "module": "attendance",
                "children": [
                    {
                        "title": "Take",
                        "module": "attendance",
                        "path": "/students/attendance/take"
                    },
                    {
                        "title": "Update",
                        "module": "attendance",
                        "path": "/students/attendance/update"
                    },
                    {
                        "title": "Leaves",
                        "module": "attendance",
                        "path": "/students/attendance/leaves"
                    }
                ]
            },
            {
                "title": "Reports",
                "module": "attendance",
                "children": [
                    {
                        "title": "Daily",
                        "module": "attendance",
                        "path": "/students/attendance/reports/daily"
                    },
                    {
                        "title": "Monthly",
                        "module": "attendance",
                        "path": "/students/attendance/reports/monthly"
                    },
                    {
                        "title": "Yearly",
                        "module": "attendance",
                        "path": "/students/attendance/reports/yearly"
                    }
                ]
            }
        ]
    },
    {
        "title": "Teachers",
        "module": "admin-payroll",
        "children": [
            {
                "title": "Designations",
                "module": "admin-payroll",
                "path": "/teachers/designations"
            },
            {
                "title": "Registration",
                "module": "admin-payroll",
                "path": "/teachers/register"
            },
            {
                "title": "Assign",
                "module": "admin-payroll",
                "path": "/teachers/assign"
            },
            {
                "title": "Update",
                "module": "admin-payroll",
                "path": "/teachers/update"
            },
            {
                "title": "Payroll",
                "module": "admin-payroll",
                "path": "/teachers/payroll"
            },
            {
                "title": "Qualifications",
                "module": "admin-payroll",
                "path": "/teachers/qualifications"
            },
            {
                "title": "List",
                "module": "admin-payroll",
                "path": "/teachers/list"
            },
            {
                "title": "Settings",
                "module": "admin-payroll",
                "path": "/teachers/settings"
            }
        ]
    },
    {
        "title": "Timesheet",
        "module": "attendance",
        "children": [
            {
                "title": "Record",
                "module": "attendance",
                "children": [
                    {
                        "title": "Take",
                        "module": "attendance",
                        "path": "/teachers/attendance/take"
                    },
                    {
                        "title": "Update",
                        "module": "attendance",
                        "path": "/teachers/attendance/update"
                    },
                    {
                        "title": "Leaves",
                        "module": "attendance",
                        "path": "/teachers/attendance/leaves"
                    }
                ]
            },
            {
                "title": "Reports",
                "module": "attendance",
                "children": [
                    {
                        "title": "Daily",
                        "module": "attendance",
                        "path": "/teachers/attendance/reports/daily"
                    },
                    {
                        "title": "Monthly",
                        "module": "attendance",
                        "path": "/teachers/attendance/reports/monthly"
                    },
                    {
                        "title": "Yearly",
                        "module": "attendance",
                        "path": "/teachers/attendance/reports/yearly"
                    }
                ]
            }
        ]
    },
    {
        "title": "Exams",
        "module": "exams",
        "children": [
            {
                "title": "List",
                "module": "exams",
                "path": "/exams/list"
            },
            {
                "title": "Grades",
                "module": "exams",
                "path": "/exams/grades"
            },
            {
                "title": "Routines",
                "module": "exams",
                "path": "/exams/routines"
            },
            {
                "title": "Marks",
                "module": "exams",
                "children": [
                    {
                        "title": "Input",
                        "module": "exams",
                        "path": "/exams/marks/input"
                    },
                    {
                        "title": "Update",
                        "module": "exams",
                        "path": "/exams/marks/update"
                    }
                ]
            },
            {
                "title": "Results",
                "module": "exams",
                "children": [
                    {
                        "title": "List",
                        "module": "exams",
                        "path": "/exams/results"
                    },
                    {
                        "title": "Process",
                        "module": "exams",
                        "path": "/exams/results/process"
                    },
                    {
                        "title": "Publish",
                        "module": "exams",
                        "path": "/exams/results/publish"
                    }
                ]
            },
            {
                "title": "Marksheet",
                "module": "exams",
                "path": "/exams/marksheet"
            },
            {
                "title": "Transcripts",
                "module": "exams",
                "path": "/exams/transcripts"
            },
            {
                "title": "Attendance",
                "module": "exams",
                "children": [
                    {
                        "title": "Submit",
                        "module": "exams",
                        "path": "/exams/attendance/submit"
                    },
                    {
                        "title": "List",
                        "module": "exams",
                        "path": "/exams/attendance/list"
                    }
                ]
            }
        ]
    },
    {
        "title": "Documents",
        "module": "documents",
        "children": [
            {
                "title": "Student ID Card",
                "module": "documents",
                "children": [
                    {
                        "title": "Templates",
                        "module": "documents",
                        "path": "/documents/id-cards/student/templates"
                    },
                    {
                        "title": "Download",
                        "module": "documents",
                        "path": "/documents/id-cards/student/download"
                    }
                ]
            },
            {
                "title": "Teacher ID Card",
                "module": "documents",
                "children": [
                    {
                        "title": "Templates",
                        "module": "documents",
                        "path": "/documents/id-cards/teacher/templates"
                    },
                    {
                        "title": "Download",
                        "module": "documents",
                        "path": "/documents/id-cards/teacher/download"
                    }
                ]
            },
            {
                "title": "Officer ID Card",
                "module": "documents",
                "children": [
                    {
                        "title": "Templates",
                        "module": "documents",
                        "path": "/documents/id-cards/officer/templates"
                    },
                    {
                        "title": "Download",
                        "module": "documents",
                        "path": "/documents/id-cards/officer/download"
                    }
                ]
            },
            {
                "title": "Club Member Card",
                "module": "documents",
                "children": [
                    {
                        "title": "Templates",
                        "module": "documents",
                        "path": "/documents/id-cards/club/templates"
                    },
                    {
                        "title": "Download",
                        "module": "documents",
                        "path": "/documents/id-cards/club/download"
                    }
                ]
            },
            {
                "title": "Learner Cards",
                "module": "documents",
                "children": [
                    {
                        "title": "Issue & Design",
                        "module": "documents",
                        "path": "/documents/learner-cards"
                    }
                ]
            },
            {
                "title": "Admit Cards",
                "module": "documents",
                "children": [
                    {
                        "title": "Templates",
                        "module": "documents",
                        "path": "/documents/admit-cards/templates"
                    },
                    {
                        "title": "Download",
                        "module": "documents",
                        "path": "/documents/admit-cards/download"
                    }
                ]
            },
            {
                "title": "TC",
                "module": "documents",
                "children": [
                    {
                        "title": "Templates",
                        "module": "documents",
                        "path": "/documents/tc/templates"
                    },
                    {
                        "title": "Download",
                        "module": "documents",
                        "path": "/documents/tc/download"
                    }
                ]
            },
            {
                "title": "Testimonials",
                "module": "documents",
                "children": [
                    {
                        "title": "Templates",
                        "module": "documents",
                        "path": "/documents/testimonials/templates"
                    },
                    {
                        "title": "Download",
                        "module": "documents",
                        "path": "/documents/testimonials/download"
                    }
                ]
            },
            {
                "title": "Certificates",
                "module": "documents",
                "children": [
                    {
                        "title": "Templates",
                        "module": "documents",
                        "path": "/documents/certificates/templates"
                    },
                    {
                        "title": "Download",
                        "module": "documents",
                        "path": "/documents/certificates/download"
                    }
                ]
            },
            {
                "title": "Receipts",
                "module": "documents",
                "children": [
                    {
                        "title": "Templates",
                        "module": "documents",
                        "path": "/documents/receipts/templates"
                    },
                    {
                        "title": "Download",
                        "module": "documents",
                        "path": "/documents/receipts/download"
                    }
                ]
            }
        ]
    },
    {
        "title": "Library",
        "module": "library",
        "children": [
            {
                "title": "Setup",
                "module": "library",
                "children": [
                    {
                        "title": "Categories",
                        "module": "library",
                        "path": "/library/setup/categories"
                    },
                    {
                        "title": "Writers",
                        "module": "library",
                        "path": "/library/setup/writers"
                    },
                    {
                        "title": "Books",
                        "module": "library",
                        "path": "/library/setup/books"
                    },
                    {
                        "title": "Publishers",
                        "module": "library",
                        "path": "/library/setup/publishers"
                    },
                    {
                        "title": "Shelves",
                        "module": "library",
                        "path": "/library/setup/shelves"
                    }
                ]
            },
            {
                "title": "Student",
                "module": "library",
                "children": [
                    {
                        "title": "Issue",
                        "module": "library",
                        "path": "/library/student/issue"
                    },
                    {
                        "title": "Return",
                        "module": "library",
                        "path": "/library/student/return"
                    }
                ]
            },
            {
                "title": "Teacher",
                "module": "library",
                "children": [
                    {
                        "title": "Issue",
                        "module": "library",
                        "path": "/library/teacher/issue"
                    },
                    {
                        "title": "Return",
                        "module": "library",
                        "path": "/library/teacher/return"
                    }
                ]
            }
        ]
    },
    {
        "title": "Hostels",
        "module": "hostel",
        "children": [
            {
                "title": "List",
                "module": "hostel",
                "path": "/hostels/list"
            },
            {
                "title": "Rooms & Seats",
                "module": "hostel",
                "path": "/hostels/rooms"
            },
            {
                "title": "Allocations",
                "module": "hostel",
                "path": "/hostels/allocations"
            },
            {
                "title": "Applicants",
                "module": "hostel",
                "path": "/hostels/applicants"
            },
            {
                "title": "Reports",
                "module": "hostel",
                "children": [
                    {
                        "title": "Vacancy",
                        "module": "hostel",
                        "path": "/hostels/reports/vacancy"
                    },
                    {
                        "title": "Fees",
                        "module": "hostel",
                        "path": "/hostels/reports/fees"
                    },
                    {
                        "title": "Summary",
                        "module": "hostel",
                        "path": "/hostels/reports"
                    }
                ]
            },
            {
                "title": "Unallocate",
                "module": "hostel",
                "path": "/hostels/unallocations"
            }
        ]
    },
    {
        "title": "Notices",
        "module": "notices",
        "path": "/notices"
    },
    {
        "title": "Announcements",
        "module": "announcements",
        "path": "/announcements"
    },
    {
        "title": "Clubs",
        "module": "clubs",
        "children": [
            {
                "title": "Categories",
                "module": "clubs",
                "path": "/clubs/categories"
            },
            {
                "title": "Create",
                "module": "clubs",
                "path": "/clubs/create"
            },
            {
                "title": "List",
                "module": "clubs",
                "path": "/clubs/list"
            },
            {
                "title": "Moderators",
                "module": "clubs",
                "path": "/clubs/moderators"
            },
            {
                "title": "Members",
                "module": "clubs",
                "path": "/clubs/members"
            },
            {
                "title": "News",
                "module": "clubs",
                "path": "/clubs/news"
            },
            {
                "title": "Notices",
                "module": "clubs",
                "path": "/clubs/notices"
            }
        ]
    },
    {
        "title": "News",
        "module": "website-builder",
        "children": [
            {
                "title": "List",
                "module": "website-builder",
                "path": "/news/list"
            },
            {
                "title": "Create",
                "module": "website-builder",
                "path": "/news/create"
            }
        ]
    },
    {
        "title": "Awards",
        "module": "website-builder",
        "children": [
            {
                "title": "List",
                "module": "website-builder",
                "path": "/awards/list"
            },
            {
                "title": "Create",
                "module": "website-builder",
                "path": "/awards/create"
            }
        ]
    },
    {
        "title": "Events",
        "module": "website-builder",
        "path": "/events"
    },
    {
        "title": "Alumni",
        "module": "sis",
        "children": [
            {
                "title": "List",
                "module": "sis",
                "path": "/alumni/list"
            },
            {
                "title": "Create",
                "module": "sis",
                "path": "/alumni/create"
            }
        ]
    },
    {
        "title": "Institution",
        "module": "website-builder",
        "children": [
            {
                "title": "About",
                "module": "website-builder",
                "path": "/institution/about"
            },
            {
                "title": "Missions",
                "module": "website-builder",
                "path": "/institution/missions"
            },
            {
                "title": "Visions",
                "module": "website-builder",
                "path": "/institution/visions"
            },
            {
                "title": "Milestones",
                "module": "website-builder",
                "path": "/institution/milestones"
            },
            {
                "title": "History",
                "module": "website-builder",
                "path": "/institution/histories"
            },
            {
                "title": "Infrastructure",
                "module": "website-builder",
                "path": "/institution/infrastructure"
            },
            {
                "title": "Campus",
                "module": "website-builder",
                "path": "/institution/campus"
            },
            {
                "title": "Facilities",
                "module": "website-builder",
                "path": "/institution/facilities"
            },
            {
                "title": "Board",
                "module": "website-builder",
                "path": "/institution/board"
            },
            {
                "title": "Institution Head",
                "module": "website-builder",
                "path": "/institution/head"
            },
            {
                "title": "Governing Board",
                "module": "website-builder",
                "path": "/institution/governing-board"
            },
            {
                "title": "Hub",
                "module": "website-builder",
                "path": "/institution/hub"
            },
            {
                "title": "Theme & Page Builder",
                "module": "website-builder",
                "path": "/institution/page-builder"
            }
        ]
    },
    {
        "title": "Officers",
        "module": "officers",
        "children": [
            {
                "title": "Registration",
                "module": "officers",
                "path": "/officers/register"
            },
            {
                "title": "List",
                "module": "officers",
                "path": "/officers/list"
            },
            {
                "title": "Update",
                "module": "officers",
                "path": "/officers/update"
            },
            {
                "title": "Payroll",
                "module": "officers",
                "path": "/officers/payroll"
            },
            {
                "title": "Hostels",
                "module": "officers",
                "path": "/officers/management/hostels"
            },
            {
                "title": "Library",
                "module": "officers",
                "path": "/officers/management/library"
            },
            {
                "title": "Club",
                "module": "officers",
                "path": "/officers/management/club"
            },
            {
                "title": "Others",
                "module": "officers",
                "path": "/officers/management/others"
            }
        ]
    },
    {
        "title": "Messages",
        "module": "communications",
        "children": [
            {
                "title": "SMS",
                "module": "communications",
                "path": "/messages/sms"
            },
            {
                "title": "Email",
                "module": "communications",
                "path": "/messages/email"
            },
            {
                "title": "Contacts",
                "module": "communications",
                "path": "/messages/contacts"
            },
            {
                "title": "Facebook",
                "module": "communications",
                "path": "/messages/facebook"
            },
            {
                "title": "Whatsapp",
                "module": "communications",
                "path": "/messages/whatsapp"
            },
            {
                "title": "Instagram",
                "module": "communications",
                "path": "/messages/instagram"
            }
        ]
    },
    {
        "title": "Salaries",
        "module": "admin-payroll",
        "children": [
            {
                "title": "Payrolls",
                "module": "admin-payroll",
                "path": "/salaries/payrolls"
            },
            {
                "title": "Teachers",
                "module": "admin-payroll",
                "path": "/salaries/teachers"
            },
            {
                "title": "TeacherPay",
                "module": "admin-payroll",
                "path": "/salaries/teachers/payments"
            },
            {
                "title": "Officers",
                "module": "admin-payroll",
                "path": "/salaries/officers"
            },
            {
                "title": "OfficerPay",
                "module": "admin-payroll",
                "path": "/salaries/officers/payments"
            }
        ]
    },
    {
        "title": "Finance",
        "module": "fees",
        "children": [
            {
                "title": "Fee Adjustments",
                "module": "fees",
                "children": [
                    {
                        "title": "Education Configure",
                        "module": "fees",
                        "path": "/finance/fees/education/configure"
                    },
                    {
                        "title": "Education Dues",
                        "module": "fees",
                        "path": "/finance/fees/education/make"
                    },
                    {
                        "title": "Admission Fee",
                        "module": "fees",
                        "path": "/finance/fees/admissions"
                    },
                    {
                        "title": "Course Fee",
                        "module": "fees",
                        "path": "/finance/fees/courses"
                    },
                    {
                        "title": "Exam Fee",
                        "module": "fees",
                        "path": "/finance/fees/exam"
                    },
                    {
                        "title": "Hostel Fees",
                        "module": "fees",
                        "path": "/finance/fees/hostels"
                    },
                    {
                        "title": "Other Fees",
                        "module": "fees",
                        "path": "/finance/fees/others"
                    },
                    {
                        "title": "Fee Heads & Waivers",
                        "module": "fees",
                        "path": "/finance/fees/accounting"
                    }
                ]
            },
            {
                "title": "View Payments",
                "module": "fees",
                "children": [
                    {
                        "title": "Counter Payment Desk",
                        "module": "fees",
                        "path": "/finance/counter"
                    },
                    {
                        "title": "Education",
                        "module": "fees",
                        "children": [
                            {
                                "title": "List",
                                "module": "fees",
                                "path": "/finance/payments/education"
                            },
                            {
                                "title": "Paid",
                                "module": "fees",
                                "path": "/finance/payments/education/paid"
                            },
                            {
                                "title": "Unpaid",
                                "module": "fees",
                                "path": "/finance/payments/education/unpaid"
                            }
                        ]
                    },
                    {
                        "title": "Admission",
                        "module": "fees",
                        "children": [
                            {
                                "title": "List",
                                "module": "fees",
                                "path": "/finance/payments/admission"
                            },
                            {
                                "title": "Paid",
                                "module": "fees",
                                "path": "/finance/payments/admission/paid"
                            },
                            {
                                "title": "Unpaid",
                                "module": "fees",
                                "path": "/finance/payments/admission/unpaid"
                            }
                        ]
                    },
                    {
                        "title": "Exam",
                        "module": "fees",
                        "children": [
                            {
                                "title": "List",
                                "module": "fees",
                                "path": "/finance/payments/exam"
                            },
                            {
                                "title": "Paid",
                                "module": "fees",
                                "path": "/finance/payments/exam/paid"
                            },
                            {
                                "title": "Unpaid",
                                "module": "fees",
                                "path": "/finance/payments/exam/unpaid"
                            }
                        ]
                    },
                    {
                        "title": "Hostels",
                        "module": "fees",
                        "children": [
                            {
                                "title": "List",
                                "module": "fees",
                                "path": "/finance/payments/hostels"
                            },
                            {
                                "title": "Paid",
                                "module": "fees",
                                "path": "/finance/payments/hostels/paid"
                            },
                            {
                                "title": "Unpaid",
                                "module": "fees",
                                "path": "/finance/payments/hostels/unpaid"
                            }
                        ]
                    },
                    {
                        "title": "Course Payments",
                        "module": "lms",
                        "path": "/finance/payments/courses"
                    },
                    {
                        "title": "Other Fees",
                        "module": "fees",
                        "children": [
                            {
                                "title": "List",
                                "module": "fees",
                                "path": "/finance/payments/other"
                            },
                            {
                                "title": "Paid",
                                "module": "fees",
                                "path": "/finance/payments/other/paid"
                            },
                            {
                                "title": "Unpaid",
                                "module": "fees",
                                "path": "/finance/payments/other/unpaid"
                            }
                        ]
                    },
                    {
                        "title": "All Transactions",
                        "module": "fees",
                        "path": "/finance/transactions"
                    },
                    {
                        "title": "Course Transactions",
                        "module": "lms",
                        "path": "/finance/transactions/courses"
                    },
                    {
                        "title": "Payment Gateways",
                        "module": "configure-payments",
                        "path": "/finance/gateways"
                    },
                    {
                        "title": "Transaction Fee",
                        "module": "fees",
                        "path": "/finance/transaction-fee"
                    }
                ]
            },
            {
                "title": "Balance & Withdraws",
                "module": "fees",
                "children": [
                    {
                        "title": "Balance Withdraw",
                        "module": "fees",
                        "path": "/finance/withdraw"
                    },
                    {
                        "title": "Funds & Ledgers",
                        "module": "fees",
                        "path": "/finance/funds"
                    },
                    {
                        "title": "Withdraw Transactions",
                        "module": "fees",
                        "path": "/finance/withdraw/transactions"
                    }
                ]
            },
            {
                "title": "Purchases & Inventory",
                "module": "accounting",
                "children": [
                    {
                        "title": "Inventory List",
                        "module": "accounting",
                        "path": "/inventory/list"
                    },
                    {
                        "title": "Stock Purchase & New",
                        "module": "accounting",
                        "path": "/inventory/new"
                    },
                    {
                        "title": "Suppliers & Vendors",
                        "module": "accounting",
                        "path": "/inventory/suppliers"
                    },
                    {
                        "title": "Purchase Expenses",
                        "module": "accounting",
                        "path": "/inventory/expenses"
                    },
                    {
                        "title": "Expense Transactions",
                        "module": "accounting",
                        "path": "/inventory/transactions"
                    },
                    {
                        "title": "Unpaid Purchase Bills",
                        "module": "accounting",
                        "path": "/inventory/unpaid"
                    }
                ]
            }
        ]
    },
    {
        "title": "Config",
        "module": "settings",
        "children": [
            {
                "title": "Admin Management",
                "module": "admins",
                "path": "/config/admins"
            },
            {
                "title": "Architecture",
                "module": "system",
                "path": "/config/system"
            },
            {
                "title": "Meta",
                "module": "configure-meta",
                "path": "/config/meta"
            }
        ]
    },
    {
        "title": "Directory",
        "module": "modules",
        "path": "/config/modules"
    },
    {
        "title": "Settings",
        "module": "settings",
        "path": "/config/settings"
    },
    {
        "title": "Zoom Integration",
        "module": "settings",
        "path": "/config/zoom"
    },
    {
        "title": "Notifications",
        "module": "admin-profile",
        "path": "/account/notifications"
    },
    {
        "title": "Profile",
        "module": "admin-profile",
        "path": "/account/profile"
    },
    {
        "title": "Preferences",
        "module": "admin-settings",
        "path": "/account/settings"
    }
];
export default adminNavData;
