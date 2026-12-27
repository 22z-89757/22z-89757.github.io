---
title: 算法训练day9 -- 栈与队列part01
date: 2026-07-09 22:00:00
tags: 
    - C#
    - 算法
categories: 
    - 日常算法训练记录
---

# day9 -- 栈与队列part01

#### 理论基础：[栈与队列理论基础 | 栈 | 队列 | 容器适配器 | 代码随想录](https://programmercarl.com/%E6%A0%88%E4%B8%8E%E9%98%9F%E5%88%97%E7%90%86%E8%AE%BA%E5%9F%BA%E7%A1%80.html)

---

### 232.用栈实现队列

- 力扣题目链接：[232. 用栈实现队列 - 力扣（LeetCode）](https://leetcode.cn/problems/implement-queue-using-stacks/)
- 文章讲解：[232.用栈实现队列 | 栈 | 队列 | 模拟 | 代码随想录](https://programmercarl.com/0232.%E7%94%A8%E6%A0%88%E5%AE%9E%E7%8E%B0%E9%98%9F%E5%88%97.html#%E7%AE%97%E6%B3%95%E5%85%AC%E5%BC%80%E8%AF%BE)
- 视频讲解：[栈的基本操作！ | LeetCode：232.用栈实现队列_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1nY4y1w7VC/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

用一个输入栈，一个输出栈来实现

```csharp
public class MyQueue {
    Stack<int> i;
    Stack<int> o;

    public MyQueue() {
        i = new Stack<int>();
        o = new Stack<int>();
    }
    
    public void Push(int x) {
        if (i.Count == 0){
            while(o.Count > 0){
                i.Push(o.Pop());
            }
            i.Push(x);
        }
        else if (o.Count == 0){
            i.Push(x);
        }
    }
    
    public int Pop() {
        if (o.Count == 0){
            while(i.Count > 1){ //pop第一个
                o.Push(i.Pop());
            }
            return i.Pop();
        }
        else //(i.Count == 0)
        {
            return o.Pop();
        }
        
    }
    
    public int Peek() {
        if (o.Count == 0){
            while(i.Count > 0){
                o.Push(i.Pop());
            }
            return o.Peek();
        }
        else//(i.Count == 0)
        {
            return o.Peek();
        }
    }
    
    public bool Empty() {
        if (i.Count == 0 && o.Count == 0) return true;
        return false;
    }
}

/**
 * Your MyQueue object will be instantiated and called as such:
 * MyQueue obj = new MyQueue();
 * obj.Push(x);
 * int param_2 = obj.Pop();
 * int param_3 = obj.Peek();
 * bool param_4 = obj.Empty();
 */
```

### 225.用队列实现栈

- 力扣题目链接：[225. 用队列实现栈 - 力扣（LeetCode）](https://leetcode.cn/problems/implement-stack-using-queues/description/)
- 文章讲解：[225. 用队列实现栈 | 队列 | 栈 | 模拟 | 代码随想录](https://programmercarl.com/0225.%E7%94%A8%E9%98%9F%E5%88%97%E5%AE%9E%E7%8E%B0%E6%A0%88.html)
- 视频讲解：[队列的基本操作！ | LeetCode：225. 用队列实现栈_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1Fd4y1K7sm/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

用一个队列就可实现：

思路是首尾相接

动画：![225.用队列实现栈](/assets/算法训练/225.用队列实现栈-20260418120847-q43pn2p.gif)

```csharp
public class MyStack {

    Queue<int> q; 

    public MyStack() {
        q = new Queue<int>();
    }
    
    public void Push(int x) {
        q.Enqueue(x);
    }
    
    public int Pop() {
        int count = q.Count;
        while (count-- > 1){
            q.Enqueue(q.Dequeue());
        }
        return q.Dequeue();
    }
    
    public int Top() {
        int count = q.Count;
        while (count-- > 1){
            q.Enqueue(q.Dequeue());
        }
        int res = q.Peek();
        q.Enqueue(q.Dequeue());
        return res;
    }
    
    public bool Empty() {
        if (q.Count == 0) return true;
        return false;
    }
}
```

### 20.有效的括号

- 力扣题目链接：[20. 有效的括号 - 力扣（LeetCode）](https://leetcode.cn/problems/valid-parentheses/description/)
- 文章讲解：[20. 有效的括号 | 栈 | 括号匹配 | 对称匹配 | 代码随想录](https://programmercarl.com/0020.%E6%9C%89%E6%95%88%E7%9A%84%E6%8B%AC%E5%8F%B7.html#%E7%AE%97%E6%B3%95%E5%85%AC%E5%BC%80%E8%AF%BE)
- 视频讲解：[栈的拿手好戏！| LeetCode：20. 有效的括号_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV1AF411w78g/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

很直观的解法动画：

![20.有效括号](/assets/算法训练/20.有效括号-20260418120757-0baf5v6.gif)

```csharp
public class Solution {
    public bool IsValid(string s) {
        Stack<char> s1 = new Stack<char>();
        foreach (char i in s){
            if (i == '(' || i == '[' || i == '{') s1.Push(i);
            else if (i == ')'){
				//记得检查非空，不然Peek()报错
                if (s1.Count == 0) return false;
                if (s1.Peek() != '(') return false;
                else s1.Pop();
            }
            else if (i == ']'){
                if (s1.Count == 0) return false;
                if (s1.Peek() != '[') return false;
                else s1.Pop();
            }
            else{ //if (i == '}')
                if (s1.Count == 0) return false;
                if (s1.Peek() != '{') return false;
                else s1.Pop();
            }
        }
        if (s1.Count != 0) return false;
        return true;
    }
}
```

### 1047.删除字符串中的所有相邻重复项

- 力扣题目链接：[1047. 删除字符串中的所有相邻重复项 - 力扣（LeetCode）](https://leetcode.cn/problems/remove-all-adjacent-duplicates-in-string/description/)
- 文章链接：[1047. 删除字符串中的所有相邻重复项 | 栈 | 相邻重复项 | 匹配问题 | 代码随想录](https://programmercarl.com/1047.%E5%88%A0%E9%99%A4%E5%AD%97%E7%AC%A6%E4%B8%B2%E4%B8%AD%E7%9A%84%E6%89%80%E6%9C%89%E7%9B%B8%E9%82%BB%E9%87%8D%E5%A4%8D%E9%A1%B9.html)
- 视频链接：[栈的好戏还要继续！| LeetCode：1047. 删除字符串中的所有相邻重复项_哔哩哔哩_bilibili](https://www.bilibili.com/video/BV12a411P7mw/?vd_source=ca596f9fc776c09f7a5700d64ca5c162)

---

思路和上面的很像：

```csharp
public class Solution {
    public string RemoveDuplicates(string s) {
        Stack<char> s1 = new Stack<char>();
        foreach (char i in s){
            if (s1.Count == 0) s1.Push(i);
            else{
                if(s1.Peek() == i) s1.Pop();
                else s1.Push(i);
            }
        }
        return new string(s1.Reverse().ToArray()); 
    }
}
```
