"""Compile the exam's own tables and teaching examples into reproducible lessons."""
import re
import sqlite3
from contextlib import closing
from lxml import html


def run_sql(script):
    with closing(sqlite3.connect(':memory:')) as db:
        db.execute('PRAGMA foreign_keys=ON')
        for stmt in script['init']:
            db.execute(stmt)
        for change, query in script['seq']:
            if change:
                db.execute(change)
            data = db.execute(query)
            yield [[col[0] for col in data.description]] + [
                ['NULL' if x is None else str(x) for x in row] for row in data]


def result(table):
    rows = table[1:]
    if not rows:
        return '0 行（空结果）'
    if len(rows) == 1:
        return ' / '.join(rows[0])
    return f'{len(rows)} 行，' + '、'.join(' / '.join(r) for r in rows)


def lesson(labs, scripts, key, title, scene, init, common, variants, ask='最后会得到什么结果？'):
    out = labs[key] = dict(title=title, scene=scene, ask=ask, variants=[])
    for index, (label, tail) in enumerate(variants):
        stages = common + tail
        token = key + '.' + str(index)
        script = scripts[token] = dict(init=init, seq=[[s[3] if len(s)>3 else '',s[1]] for s in stages])
        tables = list(run_sql(script))
        steps = []
        for (name, query, why, *_), (change, _), tab in zip(stages, script['seq'], tables):
            code = (change+';\n' if change else '') + query + ';'
            steps.append(dict(name=name, code=code, note=why, table=tab))
        out['variants'].append(dict(label=label, token=token, steps=steps, result=result(tables[-1])))
    assert out['variants'][0]['result'] != out['variants'][1]['result'], key


def basics(labs, scripts):
    school = ["CREATE TABLE 成绩(学号 INTEGER PRIMARY KEY,姓名 TEXT,班 TEXT,分数 INTEGER CHECK(分数 BETWEEN 0 AND 100))",
              "INSERT INTO 成绩 VALUES(1,'王明','甲',90),(2,'王小月','甲',96),(3,'李青','乙',70),(4,'陈贝','乙',NULL)"]
    base = 'SELECT 姓名,班,分数 FROM 成绩'
    def simple(k,t,story,middle,note,a,b,*,init=school,first=base,explain='每人占一行。陈贝还没录入分数，NULL 表示未知。'):
        lesson(labs,scripts,k,t,story,init,[('看原始数据',first,explain),('拆开看',middle,note)],
               [(s[0],[('检验结果',*s[1:])]) for s in (a,b)])
    simple('tuple','成绩单的一格能填什么？','教务处规定成绩只能在 0 到 100 之间。试着给陈贝录分。',
           'SELECT 学号,姓名,分数 FROM 成绩 WHERE 学号=4','一整行叫元组。最后一格是分量，它允许的分数范围叫域。',
           ('填 86','SELECT 姓名,分数 FROM 成绩 WHERE 学号=4','86 在允许范围内，原来的空格变为 86。','UPDATE OR IGNORE 成绩 SET 分数=86 WHERE 学号=4'),
           ('填 108','SELECT 姓名,分数 FROM 成绩 WHERE 学号=4','108 超出范围。这里指定了忽略违约行，原值仍为空。','UPDATE OR IGNORE 成绩 SET 分数=108 WHERE 学号=4'))
    simple('key','重选同一门课能记两次吗？','规定同一个人、同一门课只能有一条记录。把两列合起来当主码。',
           "SELECT * FROM 选课 WHERE 学号=1",'学号 1 已经选了英语。只看学号，还不能确定他选的是哪门课。',
           ('再选英语','SELECT * FROM 选课','两列一起重复，OR IGNORE 跳过这次插入。',"INSERT OR IGNORE INTO 选课 VALUES(1,'英语')"),
           ('改选数学','SELECT * FROM 选课','学号相同，课程不同。两列组合是新的，可以增加一行。',"INSERT OR IGNORE INTO 选课 VALUES(1,'数学')"),
           init=['CREATE TABLE 选课(学号 INT NOT NULL,课程 TEXT NOT NULL,PRIMARY KEY(学号,课程))',"INSERT INTO 选课 VALUES(1,'英语'),(2,'英语')"],
           first='SELECT * FROM 选课',explain='两人都选英语，所以课程名也不能单独认出一行。')
    simple('sql','改分和删记录差在哪？','王明的分数录错了。观察两种数据操作对原表的影响。',
           base+' WHERE 姓名=\'王明\'','先用 SELECT 确认只选中王明，避免改到别人。',
           ('UPDATE 改分',base,'UPDATE 修改格子，王明这一行仍然存在。','UPDATE 成绩 SET 分数=88 WHERE 学号=1'),
           ('DELETE 删行',base,'DELETE 删掉整行。要改错分，应该选 UPDATE。','DELETE FROM 成绩 WHERE 学号=1'))
    simple('ddl','给通讯录增加一列','班委想把邮箱也记进通讯录。观察表头与格子的区别。',
           'SELECT 姓名 FROM 名册','SELECT 只挑出要看的列，原表结构没有改变。',
           ('增加邮箱列','SELECT * FROM 名册','ALTER 改结构。老记录也多出一格，暂时没有值。','ALTER TABLE 名册 ADD COLUMN 邮箱 TEXT'),
           ('只改姓名','SELECT * FROM 名册','UPDATE 只改值，仍然只有原来的两列。',"UPDATE 名册 SET 姓名='林秋' WHERE 学号=1"),
           init=['CREATE TABLE 名册(学号 INT,姓名 TEXT)',"INSERT INTO 名册 VALUES(1,'林春')"],first='SELECT * FROM 名册',explain='建表时只定义了学号和姓名。')
    simple('like','同样姓王，谁会被找到？','找出姓王的同学。一个叫王明，另一个叫王小月。',
           'SELECT 姓名,length(姓名) AS 字数 FROM 成绩','看王字后面还剩几个字。王明剩一个，王小月剩两个。',
           ("王%", "SELECT 姓名 FROM 成绩 WHERE 姓名 LIKE '王%'",'百分号能匹配零个或任意多个字符，两个人都符合。'),
           ("王_", "SELECT 姓名 FROM 成绩 WHERE 姓名 LIKE '王_'",'下划线只匹配一个字符，王小月多了一个字。'))
    simple('null','没录成绩等于零分吗？','老师要找还没录成绩的人。试试两种判断空值的写法。',
           'SELECT 姓名,分数= NULL AS 比较 FROM 成绩','任何值和 NULL 用等号比较，连 NULL 自己也只能得到未知。',
           ('IS NULL',base+' WHERE 分数 IS NULL','IS NULL 专门检查空值，只留下陈贝。'),
           ('= NULL',base+' WHERE 分数 = NULL','WHERE 只接受真，未知会被过滤，所以一行也没选中。'))
    simple('basic','两件上衣可以搭几套？','把每件上衣配上每条裤子，一种搭配记一行。',
           'SELECT * FROM 裤子','有三条裤子。每件上衣都有三种选择。',
           ('全部搭配','SELECT * FROM 上衣 CROSS JOIN 裤子','两件各配三条，得到 2 × 3 = 6 行。列数则相加。'),
           ('只要白衣',"SELECT * FROM 上衣 CROSS JOIN 裤子 WHERE 衣='白'",'筛掉蓝衣后，剩 1 × 3 = 3 行。'),
           init=['CREATE TABLE 上衣(衣 TEXT)','CREATE TABLE 裤子(裤 TEXT)',"INSERT INTO 上衣 VALUES('白'),('蓝')","INSERT INTO 裤子 VALUES('黑'),('灰'),('绿')"],first='SELECT * FROM 上衣',explain='两件上衣，一白一蓝。先数清第一张表的行数。')
    simple('sp','90 分能上榜吗？','发奖名单只要学号。先筛行，再挑列，观察分界线。',
           'SELECT 学号,分数 FROM 成绩 WHERE 分数 IS NOT NULL','1 号正好 90 分。记住这条边界记录。',
           ('高于 90','SELECT 学号 FROM 成绩 WHERE 分数>90','严格大于排除 90，最后只抄 2 号。'),
           ('至少 90','SELECT 学号 FROM 成绩 WHERE 分数>=90','加上等号后，1 号也入选。SELECT 列表决定抄哪一列。'))
    simple('sort','名单按什么顺序排？','老师想按成绩排队，没录入的先不排。',
           base+' WHERE 分数 IS NOT NULL','过滤掉陈贝，剩下 90、96、70 三个有效分数。',
           ('高到低',base+' WHERE 分数 IS NOT NULL ORDER BY 分数 DESC','DESC 从大到小，96 分第一。'),
           ('低到高',base+' WHERE 分数 IS NOT NULL ORDER BY 分数 ASC','ASC 从小到大，70 分第一，人数没变。'))
    simple('agg','缺考算不算一个人？','甲班两人都交卷，乙班有一个人没成绩。数学生和数分数有何区别？',
           'SELECT SUM(分数) AS 总分,ROUND(AVG(分数),1) AS 均分 FROM 成绩','总分 256。平均只除以三个已知分数，得 85.3。',
           ('COUNT(*)','SELECT COUNT(*) AS 人数 FROM 成绩','星号数整行，陈贝同样占一行。'),
           ('COUNT(分数)','SELECT COUNT(分数) AS 有分人数 FROM 成绩','指定分数列时跳过 NULL，只有三人。'))
    simple('filter','给全班颁奖还是给个人颁奖？','个人成绩超过 85 和班级均分超过 85，筛选的对象一样吗？',
           'SELECT 班,AVG(分数) AS 均分 FROM 成绩 GROUP BY 班','甲班均分 93，乙班只有一个有效分数，均分 70。',
           ('个人超 85','SELECT 姓名 FROM 成绩 WHERE 分数>85','WHERE 针对每条明细，两位同学达标。'),
           ('班均超 85','SELECT 班 FROM 成绩 GROUP BY 班 HAVING AVG(分数)>85','HAVING 看整组，留下甲班一组。'))
    simple('view','成绩窗口会跟着更新吗？','甲班老师的窗口只显示本班。底表有人改分，窗口里会发生什么？',
           'SELECT * FROM 甲班','视图保存查询定义。读取时再从成绩表挑甲班。',
           ('王明改分','SELECT * FROM 甲班','王明属于甲班，底表改分后视图显示新分。','UPDATE 成绩 SET 分数=99 WHERE 学号=1'),
           ('李青改分','SELECT * FROM 甲班','李青属于乙班，底表变了，甲班视图内容不变。','UPDATE 成绩 SET 分数=99 WHERE 学号=3'),
           init=school+["CREATE VIEW 甲班 AS SELECT 姓名,分数 FROM 成绩 WHERE 班='甲'"])
    simple('idx','给姓名加一本目录','查王明时，看看数据库中有没有我们建的姓名索引。',
           "SELECT 姓名,分数 FROM 成绩 WHERE 姓名='王明'",'没有姓名索引也能查出王明。索引影响查找方式。',
           ('建立索引',"SELECT name AS 索引 FROM sqlite_master WHERE type='index'",'目录中出现了姓名索引。具体用不用由查询优化器决定。','CREATE INDEX 姓名索引 ON 成绩(姓名)'),
           ('保持原样',"SELECT name AS 索引 FROM sqlite_master WHERE type='index'",'索引清单为空，表里的王明依然在。'))
    simple('integrity','老师能打出 110 分吗？','学校规定分数在 0 到 100 之间。观察表里的 CHECK 约束。',
           'SELECT 姓名,分数 FROM 成绩 WHERE 学号=1','原分 90。尝试更新，违反规则时跳过这行。',
           ('改为 100',base+' WHERE 学号=1','上限也在允许范围内，修改成功。','UPDATE OR IGNORE 成绩 SET 分数=100 WHERE 学号=1'),
           ('改为 110',base+' WHERE 学号=1','超出自定义范围，OR IGNORE 使旧值保留。','UPDATE OR IGNORE 成绩 SET 分数=110 WHERE 学号=1'))
    simple('trigger','偷偷记下改分前后','每当真实分数发生变化，就自动登记旧分和新分。',
           'SELECT * FROM 改分簿','触发器已就位。还没人改分，登记簿为空。',
           ('90 改成 95','SELECT * FROM 改分簿','新旧不同，触发器自动抄下这次变化。','UPDATE 成绩 SET 分数=95 WHERE 学号=1'),
           ('仍填 90','SELECT * FROM 改分簿','新旧相同，不满足 WHEN 条件，登记簿仍为空。','UPDATE 成绩 SET 分数=90 WHERE 学号=1'),
           init=school+['CREATE TABLE 改分簿(旧分 INT,新分 INT)','CREATE TRIGGER 记录 AFTER UPDATE ON 成绩 WHEN OLD.分数 IS NOT NEW.分数 BEGIN INSERT INTO 改分簿 VALUES(OLD.分数,NEW.分数); END'])
    readers=['CREATE TABLE 读者(证号 INTEGER PRIMARY KEY,姓名 TEXT)',"INSERT INTO 读者 VALUES(1,'小雨'),(2,'阿青'),(3,'安安')",
             'CREATE TABLE 借阅(证号 INT REFERENCES 读者 ON DELETE CASCADE,书号 TEXT)',"INSERT INTO 借阅 VALUES(1,'B1'),(1,'B2'),(3,'B1')",
             'CREATE TABLE 图书(书号 TEXT,书名 TEXT)',"INSERT INTO 图书 VALUES('B1','数学'),('B2','语文')"]
    def library(k,t,scene,a,b,middle='SELECT * FROM 借阅',why='小雨借了两本，安安借了一本。阿青没有借阅记录。'):
        simple(k,t,scene,middle,why,a,b,init=readers,first='SELECT * FROM 读者',explain='图书馆登记了三位读者。用证号认人，避免同名。')
    library('join','连接后会有几个证号列？','读者、借阅都有证号，试两种连接写法。',
            ('自然连接','SELECT * FROM 读者 NATURAL JOIN 借阅','同名列只有证号，按它配对后只保留一份。'),
            ('等值连接','SELECT * FROM 读者 JOIN 借阅 ON 读者.证号=借阅.证号','使用 ON 并选全部列时，两份证号都保留。'))
    library('sub','借过 B1 的人有谁？','拿读者名单逐个问，能找到他借 B1 的记录吗？',
            ('借过',"SELECT 姓名 FROM 读者 WHERE EXISTS (SELECT 1 FROM 借阅 WHERE 证号=读者.证号 AND 书号='B1')",'找到一条就算存在，留下 1 号和 3 号。'),
            ('没借过',"SELECT 姓名 FROM 读者 WHERE NOT EXISTS (SELECT 1 FROM 借阅 WHERE 证号=读者.证号 AND 书号='B1')",'对 2 号一次也找不到，NOT EXISTS 成立。'))
    library('fk','销户后借阅行还在吗？','借阅证号引用读者证号。设置级联删除后，注销一位读者。',
            ('注销小雨','SELECT * FROM 借阅','删掉 1 号读者，关联的两笔借阅跟着消失。','DELETE FROM 读者 WHERE 证号=1'),
            ('注销阿青','SELECT * FROM 借阅','2 号没有借书，借阅表不变。','DELETE FROM 读者 WHERE 证号=2'))

# Source, intermediate query, projection and a single alternate condition for each algebra problem.
ALG = """
L|RNO,BNO|RNAME|R JOIN L USING(RNO)|BNO='B1'|BNO='B2'
B|BNO,BNAME,PRICE|BNO,BNAME|B|PRICE>50|PRICE>55
B|BNAME,BNO,RNO|RNAME|B JOIN L USING(BNO) JOIN R USING(RNO)|BNAME='数据库原理'|BNAME='操作系统'
P|PNO,PNAME,AGE|PNAME,AGE|P|AGE>40|AGE>50
D|DNO,KNAME,PNO|PNAME|D JOIN V USING(DNO) JOIN P USING(PNO)|KNAME='内科'|KNAME='外科'
P|PNO,PNAME|PNAME|P|PNO NOT IN (SELECT PNO FROM V JOIN D USING(DNO) WHERE KNAME='内科')|PNO IN (SELECT PNO FROM V JOIN D USING(DNO) WHERE KNAME='内科')
SPJ|JNO,SNO|SNO|SPJ|JNO='J2'|JNO='J1'
SPJ|SNO,JNO,PNO|SNO|SPJ|JNO='J2' AND PNO='P2'|JNO='J2' AND PNO='P1'
SPJ|SNO,PNO,CITY|CITY|SPJ JOIN S USING(SNO)|PNO='P1'|PNO='P2'
R|RNO,RTYPE,PRICE|RNO,RTYPE|R|PRICE>=480|PRICE>480
B|RNO,GNO|GNAME,PHONE|B JOIN G USING(GNO)|RNO='R101'|RNO='R201'
R|RTYPE,RNO,GNO|GNAME|R JOIN B USING(RNO) JOIN G USING(GNO)|RTYPE='豪华间'|RTYPE='标准间'
M|MNO,MNAME,PRICE|MNO,MNAME|M|PRICE<15|PRICE<8
SJ|MNO,SNO|SNAME|SJ JOIN S USING(SNO)|MNO='M03'|MNO='M01'
S|SNO,SNAME|SNAME|S|SNO NOT IN (SELECT SNO FROM SJ JOIN M USING(MNO) WHERE CATEGORY='日用品')|SNO IN (SELECT SNO FROM SJ JOIN M USING(MNO) WHERE CATEGORY='日用品')
F|FNO,FNAME,PRICE|FNO,FNAME|F|PRICE>=45|PRICE>45
H|HNAME,HNO,FNO|FNAME|H JOIN S USING(HNO) JOIN F USING(FNO)|HNAME='一号厅'|HNAME='二号厅'
H|HNO,HNAME|HNAME|H|HNO NOT IN (SELECT HNO FROM S)|HNO IN (SELECT HNO FROM S)
Y|YNO,YNAME,SSEX|YNO,YNAME|Y|SSEX='女'|SSEX='男'
RY|YNO,ENO,RANK|YNAME,ENAME|RY JOIN Y USING(YNO) JOIN E USING(ENO)|RANK=1|RANK=2
E|YNO,ENO,ENAME|YNAME|E JOIN RY USING(ENO) JOIN Y USING(YNO)|ENAME='跳远'|ENAME='100米'
T|TNO,TNAME,TITLE|TNO,TNAME|T|TITLE='教授'|TITLE LIKE '%教授'
C|CNO,CNAME,TNO|TNAME|C JOIN TC USING(CNO) JOIN T USING(TNO)|CNAME='数据库'|CNAME='操作系统'
T|TNO,TNAME|TNAME|T|TNO NOT IN (SELECT TNO FROM TC)|TNO IN (SELECT TNO FROM TC)
D|ONO,HNAME,WEIGHT|HNAME,WEIGHT|D|WEIGHT>2|WEIGHT>=2
K|KNAME,KNO,ONO|ONO,AMOUNT|K JOIN O USING(KNO)|KNAME='张伟'|KNAME='李娜'
D|ONO,HNAME|ONO|D|HNAME='电器'|HNAME='食品'
P|PNO,PNAME,PRICE|PNO,PNAME|P|PRICE>=100|PRICE>=150
PR|PNO,WNO|WNAME|PR JOIN W USING(WNO)|PNO='P01'|PNO='P04'
W|WNO,WNAME|WNAME|W|WNO NOT IN (SELECT WNO FROM PR)|WNO IN (SELECT WNO FROM PR)
""".strip().splitlines()

def table_sql(node):
    init, names = [], {}
    for div in node.xpath('.//div[@class="db"]'):
        title=div.find('h4').text_content().strip()
        table=title.split()[-1]
        names[table]=title
        header,*rows=[[c.text_content().strip() for c in r] for r in div.xpath('.//tr')]
        def value(s):
            return s if re.fullmatch(r'\d+(\.\d+)?',s) else "'"+s.replace("'","''")+"'"
        init.append(f"CREATE TABLE {table}("+','.join(header)+")")
        init.append(f"INSERT INTO {table} VALUES "+','.join('('+','.join(map(value,row))+')' for row in rows))
    return init,names


def annotate(q,lab):
    # Compare sets of rows since the original questions do not request an ordering.
    def normalize(val):
        return re.sub(r'^(\d+)\.0+$',r'\1',val.strip())
    origin,changed=lab['variants']
    table=origin['steps'][-1]['table']
    expected=html.fragment_fromstring(q['ex'],create_parent=True).find('.//div[@class="result"]').text_content().replace('核算结果','')
    reference=sorted(tuple(map(normalize,row.split(' / '))) for row in expected.split('·'))
    actual=sorted(tuple(map(normalize,row)) for row in table[1:])
    assert actual==reference,(q['id'],actual,reference)
    tag=q['tags'][0]
    for index,variant in enumerate((origin,changed)):
        first,mid,last=variant['steps']
        rows=last['table'][1:]
        if tag=='having':
            rule=variant['label']
            op,n=re.search(r'(>=|<=|>)(\d+)',rule).groups()
            word={'>':'超过','>=':'至少达到','<=':'不超过'}[op]
            grouped=mid['table'][1:]
            mid['note']='按相同编号或类别归组，算出每组的'+('次数。' if 'COUNT' in rule else '总和。')+'一共得到 '+str(len(grouped))+' 组。'
            if q['v']==1:
                first['note']='L 每行记一次借阅。看书号 BNO，B1 出现 3 次，B2 出现 2 次。'
                mid['note']='按书号连到图书表，再把相同书号放一组。COUNT(*) 数出每组有几行。'
                last['note']=('《数据库原理》借了 3 次，超过 2 次。《数据结构》刚好 2 次，不能入选。' if not index else
                              '改成至少 2 次后，刚好借了 2 次的《数据结构》也能留下。')
            else:
                yes=next(row for row in grouped if [row[0]] in rows)
                no=next(row for row in grouped if [row[0]] not in rows)
                last['note']=f'要求{word} {n}。{yes[0]}的小计是 {yes[-1]}，留下。{no[0]}是 {no[-1]}，划掉。'
        elif tag in ('makeview','group'):
            other=changed['steps'][-1]['table'][1:]
            original=next(row for row in table[1:] if row not in other)
            after=next((row for row in other if row[0]==original[0]),None)
            if after:
                name=' / '.join(original[:-1] if q['v']!=9 or q['j']!=1 else original[:1])
                old,new=normalize(original[-1]),normalize(after[-1])
                if index:
                    last['note']=f'少了第一笔，{name} 的统计值从 {old} 变为 {new}。对照原表，看看少算了多少。'
                else:
                    last['note']=f'每组只输出一行。比如 {name} 这一组，算出的{table[0][-1]}是 {old}。'
        elif q['k']==4:
            n=len(mid['table'])-1
            if not rows:
                last['note']='这里没有符合条件的行。筛选时已经全部排除，挑列也不会凭空多出记录。'
            else:
                example=' / '.join(rows[0])
                last['note']=f'找到 {n} 行，只抄题目指定的列，去重后有 {len(rows)} 行。第一行是 {example}。'
        elif tag=='distinct':
            last['note']='5 笔供货中，S1 供了 3 笔，S3 供了 2 笔。'+('按供应商号去重，只有 2 家。' if not index else '直接数记录就会得到 5 笔。')


def exam(labs,scripts,bank):
    for q in bank['questions']:
        if q['k'] not in (4,5):
            continue
        key,v,j=q['id'],q['v'],q['j']
        node=html.fragment_fromstring(bank['groups'][q['g']],create_parent=True)
        init,names=table_sql(node)
        area=node.find('h3').text_content().split('/')[0].strip()
        story=q['stem'].split('〔')[0]
        tag=q['tags'][0]
        title=area+' · '+dict(two='按编号找名字',sp='筛行再选列',three='三张表找线索',diff='谁从没出现过',group='分组算总数',having='累计后筛选',makeview='建统计视图',distinct='只数不同商家',grant='给用户授权')[tag]
        if tag=='grant':
            command=html.fragment_fromstring(q['ex'],create_parent=True).find('.//pre').text_content()
            table,user=re.search(r'ON TABLE (\w+) TO (\w+)',command).groups()
            simulate(labs,key,title,story+'假设该用户起初没有权限，且没有其他授权来源。',f'{user} 不能读 {table}',command,'可以查询',f'SELECT 只允许读表，不能修改。观察 {user} 还能做什么。',('尝试查询','允许读取',f'{user} 持有 {table} 的 SELECT 权限。'),('尝试修改','拒绝修改','修改需要 UPDATE 权限，刚才只授予了 SELECT。'))
            continue
        if q['k']==4:
            src,mid,cols,from_,one,two=ALG[(v-1)*3+j-1].split('|')
            def ra(cond):
                suffix=f' FROM {from_} WHERE {cond}'
                label=('没有记录' if 'NOT IN' in cond else '有记录') if tag=='diff' else cond
                reason={'sp':'先看 WHERE 后的条件，只把符合条件的行圈出来。','diff':'按编号检查是否在目标记录中出现过。本例编号都非空。','two':'按两表共用的编号配对，符合条件的记录才留下。','three':'沿两种编号把三张表接起来。中间那张表负责搭桥。'}[tag]
                return label,[('找到对应行','SELECT '+mid+suffix,reason),('取列并去重','SELECT DISTINCT '+cols+suffix,'只抄指定的列，重复结果只留一份。这就是关系代数的投影。')]
            variants=[ra(one),ra(two)]
        else:
            sql=html.fragment_fromstring(q['ex'],create_parent=True).find('.//pre').text_content().strip().rstrip(';')
            src='L V SPJ B SJ S RY TC O PR'.split()[v-1]
            if v==9 and j==3:src='D'
            if v==7 and j==3:src='Y'
            if j in (1,3):
                # Remove one known source row inside the isolated teaching database.
                if j==3:
                    view=sql.split('(')[0].split()[-1]
                    query='SELECT * FROM '+view
                    pivot=('定义统计窗口','SELECT name AS 已建视图 FROM sqlite_master WHERE type=\'view\'','先保存查询定义。下一步才从视图里读取统计值。',sql)
                    why='重新查询视图，底表少一笔，相关的统计值就跟着变化。'
                else:
                    query=sql
                    pivot=('放大第一笔',f'SELECT * FROM {src} WHERE rowid=1','圈出实验库中的第一行。只改变它是否参加统计。')
                    why='只少了第一笔。比较同一组的统计值，其他组不会受影响。'
                variants=[('原卷数据',[pivot,('读出统计值',query,'按分组列把相同的放在一起，每组只输出一行。')]),
                          ('少第一笔',[pivot,('移走一笔再查',query,why,f'DELETE FROM {src} WHERE rowid=1')])]
            elif tag=='distinct':
                variants=[]
                for dedup in [True,False]:
                    variants.append(('按商家去重' if dedup else '每笔都计数',[
                        ('圈出 P1',"SELECT SNO,PNO FROM SPJ WHERE PNO='P1'",'同一个商家可以多次供应 P1。看清商家号有没有重复。'),
                        ('数一数',sql if dedup else sql.replace('DISTINCT ','').replace('供应商个数','供货笔数'),'商家号相同只算一次。' if dedup else '去掉 DISTINCT 后，重复的商家号也会被计入。')]))
            else:
                head,cond=sql.split(' HAVING ')
                agg=cond.split('>')[0]
                mid=head.replace(' FROM ',f', {agg} AS 小计 FROM ',1)
                variants=[]
                for c in [cond,cond.replace('>','<=') if v!=1 else cond.replace('>','>=')]:
                    variants.append((c,[('分组并计算',mid,'先把每一组的小计算出来。现在还没淘汰任何组。'),
                                        ('按小计筛组',head+' HAVING '+c,'把小计和门槛逐一比较。只有条件为真的组会留下。')]))
        lesson(labs,scripts,key,title,story,init,[('认清原表','SELECT * FROM '+src,'先看'+names[src]+'。每行是一条记录，先找出条件用到的列。')],variants)
        annotate(q,labs[key])
    print('60 exam queries matched the original answer tables')
    for k in ('two','three','diff','group','having','makeview','distinct','grant'):
        source=next(q for q in bank['questions'] if q['k'] in (4,5) and q['tags'][0]==k)
        labs[k]=dict(labs[source['id']],sample=source['id'])

# Each row is a small counterfactual: the first two stages are shared, then one event changes.
SCENES = """
arch|谁在看成绩表？|学校只有一份成绩，老师要看全班，小雨只看自己。|成绩表有 30 人|检查成绩表的定义|学号、分数两列|全校统一规定的表结构属于模式。再看下一步关注谁。|小雨查个人成绩|外模式|从用户角度只给她看自己这一行，这就是个人看到的局部结构。|查磁盘如何存表|内模式|把数据放在哪个文件、怎样组织索引，属于物理存储层。
map|换个存法会影响查分吗？|查分程序一直从同一扇窗口读取学号和分数。|程序读取两列|记住窗口不变|学号、分数|应用要的两列没变。观察调整发生在哪一层。|只换存储方式|物理独立性|文件换了位置，逻辑表没变，靠模式与内模式之间的映像隔开。|拆表并保留窗口|逻辑独立性|原表拆成两张，调整视图仍给程序同样两列，靠外模式与模式间的映像隔开。
sys|教务系统里谁负责查分？|期末录入一条成绩，小雨随后查分。|小雨考了 86 分|保存成绩记录|库里多了一行|想象文件柜和管理员。数据放在柜里，管理员按要求查找。|指认保存的数据|数据库 DB|一批有组织的数据就是数据库，86 分是其中一个值。|指认查询管理软件|管理系统 DBMS|负责读写、控制访问的软件是 DBMS。再加人员和应用等才是整个 DBS。
evo|搬家后寄错了信|图书馆和宿舍都要用小雨的地址。|原来住东街|小雨搬到西街|新地址是西街|她只向宿舍管理员登记了一次。图书馆寄信会寄到哪里？|两边各存一份|寄到东街|宿舍更新了自己的副本，图书馆还保留旧地址，副本之间不一致。|共用一条地址|寄到西街|双方都按学号查同一条记录，改一次就能一起看到。
model|一张表有哪三种规矩？|先画一张空白学生表，再写入学号和名字。|只有空表|填入 01 和小雨|已有一行|表有哪些列叫结构。下面再区分做动作和规定边界。|按学号找小雨|数据操作|查询是对已有数据采取的动作。增、删、改也属操作。|规定学号不重复|完整性约束|这条规则限制能存哪些值，阻止两个学生占同一个学号。
protect|谁能给卷子打分？|只准任课老师录分，成绩范围为 0 到 100。|成绩 80|提交一次改分请求|等待两道检查|先查人有没有权限，再查值是否合规。|学生填 90|安全性拦截|分数合理，但学生没有改分权限，第一道就被挡下。|老师填 150|完整性拦截|老师有权改，但 150 超出允许范围，第二道拦下。
audit|追查成绩改动|小雨昨天 80 分，今天变成 90 分。学校有两种需求。|原分 80|老师改成 90|现分 90|想知道谁改了，和想让传输内容保密，是两件事。|找出谁动过记录|查审计日志|审计记下操作者、时间和动作，可沿记录追查。|保护传输内容|使用加密|把明文转成密文，让无权读取的人看不懂原内容。
access|助教能看试卷吗？|助教已获任课老师授权，但许可级别低于试卷密级。|助教级别低|老师授予读取权|已有个人授权|假设只采用接下来选中的一种规则，观察能否读到试卷。|只按自主授权|可以读取|DAC 允许有权授权的人决定给谁访问，助教拿到了权限。|按强制密级检查|不能读取|MAC 的保密规则禁止低级别主体读取高级别客体，个人授权不足以放行。
fd|从学号找到班主任|每个学生只在一个班，班号 3 的班主任是陈老师。|学号 01|用学号查班号|01 属于 3 班|先用学号确定班号。能否再确定老师，要看同一班号对应几位老师。|每班一位班主任|能唯一确定|01 指向 3 班，3 班只指向陈老师，所以 01 也能确定班主任。|每班两位班主任|不能唯一确定|3 班同时对应陈、李两位老师，第二个箭头不能当函数依赖。
close|从一张线索卡找齐三列|关系有 A、B、C 三列。只允许使用 A→B 和 B→C。|目标为 ABC|列出推导规则|A→B，B→C|知道箭头左边的全部属性，就能把右边加入手里。|从 A 开始|A⁺ = ABC|先补 B，再用 B 补 C。单个 A 就够，空集推不出，所以 A 是候选码。|从 B 开始|B⁺ = BC|B 只能补 C，没有箭头能推出 A。缺一列，不能认出整行。
normal|姓名为什么总要重复写？|选课表用学号和课号一起认行。每格单值，每个学生只有一个姓名。|01 选了两门课|把姓名写进两行|小雨出现两次|只知道学号就能写姓名，根本用不到课号。假设没有其他依赖。|保留姓名列|最高 1NF|姓名只依赖组合码的一部分，这叫部分依赖，过不了第二范式。|移出姓名只留成绩与码|达到 BCNF|成绩依赖整个组合码，且没有别的非平凡依赖，决定因素都是超码。
bcnf|第三范式过了还缺什么？|R 有 A、B、C 三列，已知 AB→C 和 C→B，候选码为 AB、AC。|B 是主属性|检查 C 的闭包|只能得到 BC|C 推不出 A，所以不是超码。再看两种范式分别要求什么。|检查 3NF|通过|C→B 右边的 B 在候选码 AB 中，属于主属性，满足这一例外。|检查 BCNF|未通过|非平凡依赖左边都必须是超码。C 单独不够，所以不通过。
four|语言和爱好要写几行？|小林会两种语言，有三种爱好。语言与爱好彼此独立。|2 种语言|列出独立的爱好|3 种爱好|每种语言都可配任意爱好，不存在特定的语言爱好配对。|硬配在一张表|6 行|每种语言都写三遍，共 2 × 3 行。独立多值事实互相复制。|拆成两张表|共 5 行|语言表 2 行，爱好表 3 行，各记各的，改一种爱好不用重复改。
split|学生改名要改几处？|小雨有三门课，学号不变，姓名将改为小雪。|选课三行|核对姓名依赖|学号决定姓名|姓名跟着学生走，不取决于具体选了哪门课。|每行存姓名|要改 3 处|三门课都写了姓名，漏改一行就出现两个名字。|单独建学生表|只改 1 处|学生表只存一次姓名。三条选课记录沿学号都能找到新名字。
loss|拆开再拼会多出假记录吗？|原表只有两条记录，甲选数学，乙选英语。两人都在一班。|2 条真实选课|把选课与个人信息拆开|准备重新连接|要看连接用的公共列能不能分清这两个人。|只凭班号拼|拼出 4 行|两人都能配上两门课，多了甲选英语、乙选数学两条假记录。|凭唯一学号拼|还原 2 行|学号能唯一确定学生信息，每条选课只接上一个人，原样还原。
preserve|拆表后还能就地检查吗？|原规则只有 A→B 和 B→C。想检查同一 B 会不会指向不同 C。|检查 B→C|列出要比较的列|需要 B 和 C|先看新表中能保留哪些局部依赖，再看能否推出原规则。|拆成 AB、BC|依赖保持|两条规则各在一张表就能检查，原依赖都保住了。|拆成 AB、AC|未保持|能检查 A→B 和 A→C，但从 B 出发推不出 C，漏掉了原来的约束。
plan|学校想做选课系统|老师说每人最多选三门课，课程也可能满员。|收到需求|确认人数上限|业务规则明确|先把现实规则问清，再决定怎样描述对象和表。|画学生与课程的联系|概念设计|用 E-R 图画对象和联系，先不管具体用哪种数据库。|把图转成关系表|逻辑设计|学生、课程和选课关系落实成表，标清主码与外码。
req|报名单去哪儿了？|学生提交报名单，教务处审核，学号必须为八位数字。|收到报名单|分清字段和流程|学号与审核|一个问题关心值的定义，另一个关心数据在环节之间怎样流动。|查学号怎么填|数据字典|字典记录学号的含义、长度和允许范围，能查到八位数字的要求。|查单子交给谁|数据流图|沿箭头从学生走向审核处理，能看到数据的来源与去向。
er|一门课能有多少人？|一个学生可以选多门课。还要反过来问，一门课能给几个人上？|小雨选两门|固定一门英语课|已有小雨|先固定学生看课程数，再固定课程看学生数，两边都要问。|允许小林也选|多对多|学生可选多门，一门也可多人选，两端都是多。|每门只收一人|学生对课程一对多|一名学生可有多门专属课，但每门课只归一个学生。
convert|联系应该放进哪张表？|学校同时管理院系、学生和课程，学生只属于一个院系。|学生有学号|分清两类联系|归属与选课|先看两边能配几个对象。选课还要记录这次考试的成绩。|院系与学生|系号放学生表|一系多人，把一端的系号放到多端学生表，作为外码。|学生与课程|另建选课表|多对多要另记每对学号和课号。成绩属于这一对，放在选课表。
acid|转账到一半发生了什么？|甲有 100 元，乙有 50 元。甲给乙转 20 元，两步放在同一事务。|甲 100，乙 50|先扣甲 20 元|甲 80，乙 50|此时少的 20 元还没进乙账户，不能把中间状态当成最终结果。|入账前失败并回滚|甲 100，乙 50|原子性要求整笔一起撤销，甲被扣的钱也退回来。|乙入账后提交|甲 80，乙 70|两边一起成功，总额仍是 150。已提交结果要能在重启后保留。
lock|两个人能同时看账本吗？|甲拿了 A 的共享锁 S，正在读。乙也要操作 A。|A 没有锁|甲申请 S 锁|甲正在读|共享锁容许其他人一起看，但读的过程中不能让别人改。|乙申请 S 锁|乙也能读|S 和 S 相容，两人一起看，数值不会因为读取而改变。|乙申请 X 锁|乙需要等待|写操作要求排它锁 X，它和甲的 S 不相容，要等甲释放。
level|同一笔余额为何读了两次？|甲第一次读到 100，乙准备改成 80 并立刻提交，甲随后再读。|余额 100|甲加 S 锁并读取|第一次读 100|关键在于甲第一次读完，是否仍握着这把共享锁。|二级，读完就放|第二次读 80|乙可以拿到 X 锁并提交新值。甲两次读数不同，叫不可重复读。|三级，结束才放|第二次读 100|甲把 S 锁留到事务结束，乙的写请求先排队，甲再次读数不变。
twophase|放下第一把锁之后|甲需要操作 A 和 B，打算先给 A 加锁。|还没有锁|申请 A 的锁|持有 A|两段锁把过程分为只拿锁和只放锁两段。看第一次解锁发生在哪。|锁 B 再放 A|符合两段锁|先拿齐再逐个释放，第一次解锁后没有再拿新锁。|放 A 再锁 B|违反两段锁|放 A 就进入收缩阶段，此后再申请 B 的锁违反协议。
grain|改两个人的分数要排队吗？|甲改一号，乙改二号，两人都要排它锁，暂不考虑其他冲突。|两行不同|甲先取得锁|一号正在修改|能否并行，取决于锁的范围有没有把二号也罩住。|只锁各自的行|可以并行|两个排它锁针对不同的行，互不冲突。|锁整张成绩表|乙要等待|两人请求同一张表的排它锁，甲放开后乙才能操作。
dead|两人各拿一把钥匙|甲乙都要改 A 和 B。甲先锁 A，乙准备拿自己的第一把锁。|A、B 空闲|甲独占 A|甲有 A|如果乙占住 B，甲就等 B，乙又等 A。画出等待箭头看能否绕回自己。|乙先锁 B 再要 A|形成死锁|甲等乙，乙等甲，两人都不先放手，等待成了环。|乙也先申请 A|只需排队|乙还没拿到 B 就开始等。甲可拿 B、做完并释放，乙再继续。
starve|为什么总轮不到小雨？|小雨在等一把锁，后面不断有新请求到达。|小雨排队|当前持有者放锁|下一位待定|每个持有者都会在有限时间内释放。问题在于下一次把锁交给谁。|总让新人插队|小雨可能饥饿|其他人一直有进展，只有小雨反复被越过，可能无限等待。|坚持先来先服务|小雨最终获锁|前面有限的请求逐一结束，新人排在后面，不会抢走她的顺序。
serial|两条箭头会不会绕成圈？|两个事务都要写 A 和 B。每个数据项上，先写者指向后写者。|先看 A|甲写 A，乙再写 A|甲 → 乙|先画出第一条边。现在换到 B，观察第二条边方向。|甲先写 B|冲突可串行化|两条边都从甲到乙，图无环，等价顺序是甲后接乙。|乙先写 B|冲突不可串行化|B 又产生乙到甲的边，构成环，不存在一致的冲突顺序。
anomaly|两次扣款少算了哪笔？|余额 100。甲扣 10，乙扣 20，乙最后写回。|余额 100|甲先读并算出新值|甲算得 90|乙也要先读后算。关键是它读到甲写回之前还是之后的余额。|乙提前读到 100|余额 80|甲写 90，乙却用旧的 100 减 20 后覆盖成 80。甲的更新丢失。|乙等甲写完再读|余额 70|乙从 90 再减 20，结果 70，两次扣款都生效。
log|断电前先保存什么？|库存从 30 改到 50。若事务没有提交，恢复时要能找回 30。|磁盘库存 30|在内存把库存改成 50|日志记 30 和 50|缓冲区里的内容可能因断电丢失。比较数据页写回磁盘前的顺序。|先持久化对应日志|符合先写日志|随后即使数据页已写回又断电，也能从持久日志找到撤销所需的旧值。|数据页先落盘|违反先写日志|这时断电可能只剩 50，缺少恢复旧值的持久记录。
check|检查点前开始的要管吗？|采用本题简化模型，检查点前已提交的更新都已落盘。|甲开始更新|写入检查点|随后系统宕机|判断是否要重做，看提交时间落在检查点哪边，不能只看开始时间。|甲在检查点前提交|可跳过甲|题设保证这一批更新已经保存，不必再补写。|甲在检查点后提交|列入重做集合|虽然开始得早，提交发生在检查点之后，更新仍可能没写回。
redo|重启后该用旧值还是新值？|账户 A 从 10 改为 12，日志保存前后值。按题设的立即更新模型恢复。|A 为 10|日志记下修改|旧 10，新 12|先找有没有提交记录。未完成的要撤回，已提交但未落盘的要补上。|未提交且已写盘|UNDO 回到 10|按旧值撤销，把没有完成的修改消掉。|已提交但未写盘|REDO 补到 12|用日志中的新值重做，保住已提交的结果。
failure|收银台突然停机|收银系统有一份昨晚的备份和今天的完整日志。|昨晚已备份|今天又有交易|收银中断|先检查数据文件还在不在，再决定从哪里开始恢复。|断电，硬盘完好|系统故障|数据文件还在，用日志撤销未完成的事务，必要时重做已提交的事务。|硬盘损坏|介质故障|先把备份装回可用介质，再使用保存在别处的日志补上后续更新。
backup|把丢失的库存找回来|周日备份库存 20。周一入库 5 件并提交，周二磁盘损坏。|周日存 20|装入周日副本|恢复出 20|备份只记录那一刻。周一的变化必须另有记录才能补回来。|有完整的后续日志|恢复到 25|把周一已提交的入库重做，20 加 5 得到 25。|只剩周日副本|只能找回 20|没有其他副本和日志，无法从周日的内容推出周一的变化。
""".strip().splitlines()


def simulate(labs,key,title,scene,start,op,mid,why,a,b):
    out=labs[key]=dict(title=title,scene=scene,ask='按这个条件，最后会怎样？',variants=[])
    for label,final,note in (a,b):
        steps=[]
        table=[['阶段','观察到的状态']]
        for name,code,value,obs in [('起点',start,start,scene),('推演',op,mid,why),('检验',label,final,note)]:
            table.append([name,value])
            steps.append(dict(name=name,code=code,note=obs,table=table[:]))
        out['variants'].append(dict(label=label,steps=steps,result=final))


def build_labs(bank):
    labs,scripts={},{}
    basics(labs,scripts)
    exam(labs,scripts,bank)
    for row in SCENES:
        fields=row.split('|')
        assert len(fields)==13,fields
        simulate(labs,*fields[:7],fields[7:10],fields[10:])
    labs['v1k8q1']=labs['level']
    simulate(labs,'v9k8q1','撤回的成绩还算数吗？','小雨原来 70 分。甲暂时改为 90 分，稍后撤销。乙在甲撤销前想查分。','已提交 70 分','甲改成 90 但未提交','新值尚未确定','如果让乙提前读，就会看到一个可能被取消的分数。',('允许读未提交值','读到 90，发生脏读','乙把 90 当真，甲却回滚到 70。乙读到了被撤销的值。'),('等待甲撤销再读','读到 70，避免脏读','等甲撤销再读，乙看到的是已确认的 70 分。'))
    assert set(labs)==set(bank['points'])|{q['id'] for q in bank['questions'] if q['k'] in (4,5)}|{'v1k8q1','v9k8q1'}
    for key,lab in labs.items():
        assert len(set(v['result'] for v in lab['variants']))==2,key
        for v in lab['variants']:
            assert len(v['steps'])==3
            for s in v['steps']:
                assert len(s['table'])>=1 and all(len(row)==len(s['table'][0]) for row in s['table'])
    print(len(labs),'lessons,',len(scripts),'SQLite runs verified')
    return labs,scripts
