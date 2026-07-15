import re
content = open('app.py', encoding='utf-8').read()
# find line of "id": 142
idx = content.find('"id": 142')
line = content[:idx].count('\n') + 1
print('ID 142 at line:', line)
